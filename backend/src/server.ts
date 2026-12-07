import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

import db from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import roomRoutes from './routes/roomRoutes.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// ------------------------------------
// Express Middleware
// ------------------------------------

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({
    origin: FRONTEND_URL
}));

app.use(express.json());

// ------------------------------------
// Root Endpoint
// ------------------------------------

app.get('/', (_req, res) => {
    res.json({
        message: 'Welcome to PuzzleVerse API',
        version: '1.0.0'
    });
});

// ------------------------------------
// Database Health Check
// ------------------------------------

app.get('/health', async (_req, res) => {
    try {
        await db.orm.public.User.limit(1).all();

        res.status(200).json({
            status: 'healthy',
            application: 'PuzzleVerse',
            database: 'connected'
        });

    } catch (error) {
        console.error('Database health check failed:', error);

        res.status(503).json({
            status: 'unhealthy',
            application: 'PuzzleVerse',
            database: 'disconnected'
        });
    }
});

// ------------------------------------
// REST API Routes
// ------------------------------------

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);

// ------------------------------------
// Create HTTP Server
// ------------------------------------

const httpServer = createServer(app);

// ------------------------------------
// Initialize Socket.IO
// ------------------------------------

const io = new Server(httpServer, {
    cors: {
        origin: FRONTEND_URL,
        methods: ['GET', 'POST']
    }
});

// ------------------------------------
// Socket.IO JWT Authentication
// ------------------------------------

io.use((socket, next) => {
    try {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication token required'));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET!
        );

        if (
            typeof decoded !== 'object' ||
            !Number.isInteger(decoded.userId)
        ) {
            return next(new Error('Invalid authentication token'));
        }

        socket.data.userId = decoded.userId;

        next();

    } catch (error) {
        console.error('Socket authentication failed:', error);

        next(new Error('Invalid or expired authentication token'));
    }
});

// ------------------------------------
// Socket.IO Connection Handler
// ------------------------------------

io.on('connection', (socket) => {

    const userId = socket.data.userId;

    console.log(`Player connected: ${userId}`);

    // Player joins a game room
    socket.on('join-room', async (roomCode: string) => {

        console.log('Received join-room event:', roomCode);

        try {

            // Validate room code
            if (typeof roomCode !== 'string' || !roomCode.trim()) {
                socket.emit('room-error', {
                    message: 'Invalid room code'
                });
                return;
            }

            const normalizedRoomCode = roomCode.trim().toUpperCase();

            // Find game room in database
            const room = await db.orm.public.GameRoom
                .where({
                    roomCode: normalizedRoomCode
                })
                .first();

            if (!room) {
                socket.emit('room-error', {
                    message: 'Game room not found'
                });
                return;
            }

            // Verify player membership
            const membership = await db.orm.public.RoomMember
                .where({
                    roomId: room.id,
                    userId
                })
                .first();

            if (!membership) {
                socket.emit('room-error', {
                    message: 'You are not a member of this game room'
                });
                return;
            }

            // Join Socket.IO room
            await socket.join(normalizedRoomCode);

            // Restore saved puzzle progress
            const savedProgress = await db.orm.public.PuzzleProgress
                .where({ roomId: room.id })
                .all();

            if (savedProgress.length === 36) {
                // Reconstruct the board from saved piece positions
                const restoredPieces = new Array(36);

                for (const progress of savedProgress) {
                    const position =
                        progress.positionY * 6 + progress.positionX;

                    if (
                        Number.isInteger(position) &&
                        position >= 0 &&
                        position < 36
                    ) {
                        restoredPieces[position] = progress.pieceId;
                    }
                }

                // Validate the reconstructed arrangement
                if (
                    restoredPieces.every(piece => Number.isInteger(piece)) &&
                    new Set(restoredPieces).size === 36
                ) {
                    socket.emit('puzzle-state-updated', {
                        pieces: restoredPieces
                    });

                    console.log(
                        `Restored puzzle progress for room ${normalizedRoomCode}`
                    );
                }
            }

            console.log('Socket joined room:', {
                socketId: socket.id,
                userId,
                roomCode: normalizedRoomCode
            });

            const connectedSockets = await io
                .in(normalizedRoomCode)
                .fetchSockets();

            // Get the user IDs of all currently connected players
            const onlineUserIds = [
                ...new Set(
                    connectedSockets.map(connectedSocket => connectedSocket.data.userId)
                )
            ];

            // Send the current online-player list to the joining client
            socket.emit('room-presence', {
                onlineUserIds
            });

            console.log('Current online users:', onlineUserIds);

            console.log(
                `Total sockets in room ${normalizedRoomCode}:`,
                connectedSockets.length
            );

            console.log(
                'Connected socket IDs:',
                connectedSockets.map(s => s.id)
            );

            console.log(
                `User ${userId} joined room ${normalizedRoomCode}`
            );

            // Confirm successful joining
            socket.emit('room-joined', {
                message: 'Successfully joined game room',
                roomCode: normalizedRoomCode
            });

            // Notify other players
            // Fetch player details
            const player = await db.orm.public.User
                .where({ id: userId })
                .first();

            socket.data.playerName = player?.name || 'Player';

            // Notify other players
            socket.to(normalizedRoomCode).emit('player-joined', {
                userId,
                name: player?.name,
                username: player?.username,
                message: 'A new player joined the room'
            });

            console.log(
                `Notifying other players in room: ${normalizedRoomCode}`
            );

            console.log('player-joined event emitted successfully');

        } catch (error) {

            console.error('Socket room joining failed:', error);

            socket.emit('room-error', {
                message: 'Unable to join game room'
            });
        }
    });

    // Receive and broadcast live cursor movements
    socket.on('cursor-move', (data) => {
        try {
            const { roomCode, x, y } = data;

            const normalizedRoomCode = roomCode?.trim().toUpperCase();

            // Verify room membership
            if (
                !normalizedRoomCode ||
                !socket.rooms.has(normalizedRoomCode)
            ) {
                return;
            }

            // Validate normalized cursor coordinates
            if (
                typeof x !== 'number' ||
                typeof y !== 'number' ||
                !Number.isFinite(x) ||
                !Number.isFinite(y) ||
                x < 0 || x > 1 ||
                y < 0 || y > 1
            ) {
                return;
            }

            // Broadcast cursor position to other players
            socket.to(normalizedRoomCode).emit('remote-cursor', {
                userId,
                name: socket.data.playerName || 'Player',
                x,
                y
            });

        } catch (error) {
            console.error('Cursor tracking failed:', error);
        }
    });

    // Receive puzzle moves and broadcast to other players
    socket.on('puzzle-move', async (data) => {
        try {
            const { roomCode, pieces } = data;
            const normalizedRoomCode = roomCode?.toUpperCase();

            // Validate room membership
            if (
                !normalizedRoomCode ||
                !socket.rooms.has(normalizedRoomCode)
            ) {
                console.log('Unauthorized puzzle move:', roomCode);
                return;
            }

            // Validate puzzle arrangement
            if (
                !Array.isArray(pieces) ||
                pieces.length !== 36 ||
                new Set(pieces).size !== 36 ||
                !pieces.every(
                    piece =>
                        Number.isInteger(piece) &&
                        piece >= 0 &&
                        piece < 36
                )
            ) {
                console.log('Invalid puzzle arrangement received');
                return;
            }

            // Find the game room
            const room = await db.orm.public.GameRoom
                .where({ roomCode: normalizedRoomCode })
                .first();

            if (!room) {
                console.log('Game room not found:', normalizedRoomCode);
                return;
            }

            const userId = socket.data.userId;

            // Save all 36 piece positions
            await db.transaction(async (tx) => {
                for (let index = 0; index < pieces.length; index++) {
                    const pieceId = pieces[index];
                    const positionX = index % 6;
                    const positionY = Math.floor(index / 6);

                    const query = tx.raw.sql`
                    INSERT INTO "PuzzleProgress"
                    (
                        "roomId",
                        "pieceId",
                        "positionX",
                        "positionY",
                        "updatedById",
                        "updatedAt"
                    )
                    VALUES
                    (
                        ${room.id},
                        ${pieceId},
                        ${positionX},
                        ${positionY},
                        ${userId},
                        NOW()
                    )
                    ON CONFLICT ("roomId", "pieceId")
                    DO UPDATE SET
                        "positionX" = EXCLUDED."positionX",
                        "positionY" = EXCLUDED."positionY",
                        "updatedById" = EXCLUDED."updatedById",
                        "updatedAt" = NOW()
                `.affectedCount().build();

                    await tx.execute(query);
                }
            });

            console.log(`Puzzle progress saved for room ${normalizedRoomCode}`);

            // Broadcast only after successful database save
            socket.to(normalizedRoomCode).emit('puzzle-state-updated', {
                pieces
            });

        } catch (error) {
            console.error('Puzzle persistence failed:', error);
        }
    });

    // Player disconnects
    // Notify other players when someone leaves
    socket.on('disconnecting', () => {

        // A socket belongs to its own private room too.
        // Ignore that room and notify actual game rooms.
        for (const roomCode of socket.rooms) {

            if (roomCode !== socket.id) {

                socket.to(roomCode).emit('player-left', {
                    userId,
                    message: 'A player left the room'
                });

                // Remove the disconnected player's cursor
                socket.to(roomCode).emit('cursor-left', {
                    userId
                });

                console.log(`User ${userId} leaving room ${roomCode}`);
            }
        }
    });

    // Log disconnection
    socket.on('disconnect', () => {
        console.log(`Player disconnected: ${userId}`);
    });
});

// ------------------------------------
// Start Server
// ------------------------------------

httpServer.listen(PORT, () => {
    console.log(`PuzzleVerse API running on http://localhost:${PORT}`);
    console.log('Socket.IO server is ready');
});

// ------------------------------------
// Graceful Shutdown
// ------------------------------------

async function shutdown() {

    console.log('Shutting down PuzzleVerse...');

    io.close(async () => {

        await db.close();

        console.log('Socket.IO and HTTP server closed.');
        console.log('Database connection closed.');

        process.exit(0);
    });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);