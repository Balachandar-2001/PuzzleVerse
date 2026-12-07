import 'dotenv/config';
import { io } from 'socket.io-client';

const playerAToken = process.env.PLAYER_A_TOKEN;
const playerBToken = process.env.PLAYER_B_TOKEN;
const roomCode = process.env.ROOM_CODE;

if (!playerAToken || !playerBToken || !roomCode) {
    throw new Error('Missing player tokens or room code in .env');
}

const playerA = io('http://localhost:5000', {
    auth: { token: playerAToken }
});

const playerB = io('http://localhost:5000', {
    auth: { token: playerBToken }
});

playerA.on('connect', () => {
    console.log('Player A connected:', playerA.id);
    playerA.emit('join-room', roomCode);
    console.log('Player A emitting join-room');
});

playerB.on('connect', () => {
    console.log('Player B connected:', playerB.id);
    console.log('Player B connected, waiting to join');
});

playerA.on('room-joined', () => {
    console.log('Player A successfully joined the room');

    setTimeout(() => {
        playerB.emit('join-room', roomCode);
    }, 1000);
});

playerB.on('room-joined', () => {
    console.log('Player B successfully joined the room');
});

playerA.on('player-joined', (data) => {
    console.log('Player A received:', data);
});

playerA.on('room-error', (data) => {
    console.log('Player A room error:', data);
});

playerB.on('room-error', (data) => {
    console.log('Player B room error:', data);
});

playerA.on('connect_error', (error) => {
    console.log('Player A connection error:', error.message);
});

playerB.on('connect_error', (error) => {
    console.log('Player B connection error:', error.message);
});

setTimeout(() => {
    playerA.disconnect();
    playerB.disconnect();
    console.log('Socket.IO test completed.');
}, 7000);