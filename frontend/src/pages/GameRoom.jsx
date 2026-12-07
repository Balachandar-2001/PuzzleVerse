import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import API from '../services/api';
import socket from '../services/socket';
import PuzzleBoard from '../components/PuzzleBoard';
import Navbar from '../components/Navbar';

import './GameRoom.css';

function GameRoom() {
    const { roomCode } = useParams();

    const [room, setRoom] = useState(null);
    const [puzzle, setPuzzle] = useState(null);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [socketStatus, setSocketStatus] = useState('Connecting...');
    const [onlineUserIds, setOnlineUserIds] = useState([]);

    // Fetch room details
    useEffect(() => {
        const fetchRoomDetails = async () => {
            try {
                const response = await API.get(`/rooms/${roomCode}`);

                setRoom(response.data.room);
                setPuzzle(response.data.puzzle);
                setMembers(response.data.members || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to load room details.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchRoomDetails();
    }, [roomCode]);

    // Socket.IO connection and real-time events
    useEffect(() => {
        const handleConnect = () => {
            console.log('Socket connected:', socket.id);
            setSocketStatus('Connected');
            socket.emit('join-room', roomCode);
        };

        const handleRoomJoined = (data) => {
            console.log('Successfully joined room:', data);
        };

        const handlePlayerJoined = (data) => {
            setOnlineUserIds(prev =>
                prev.some(id => String(id) === String(data.userId))
                    ? prev
                    : [...prev, data.userId]
            );

            setMembers(previousMembers => {
                const alreadyExists = previousMembers.some(member => {
                    const memberId = member.userId || member.user?.id;
                    return String(memberId) === String(data.userId);
                });

                if (alreadyExists) {
                    return previousMembers;
                }

                return [
                    ...previousMembers,
                    {
                        id: data.userId,
                        userId: data.userId,
                        user: {
                            id: data.userId,
                            name: data.name,
                            username: data.username
                        }
                    }
                ];
            });
        };

        const handleRoomPresence = (data) => {
            console.log('Current room presence:', data.onlineUserIds);
            setOnlineUserIds(data.onlineUserIds || []);
        };

        const handlePlayerLeft = (data) => {
            setOnlineUserIds(prev =>
                prev.filter(id => String(id) !== String(data.userId))
            );

            console.log('Player left:', data);
        };

        const handleConnectError = (err) => {
            console.error('Socket connection error:', err.message);
            setSocketStatus('Connection failed');
        };

        const handleDisconnect = () => {
            setSocketStatus('Disconnected');
        };

        socket.on('connect', handleConnect);
        socket.on('room-joined', handleRoomJoined);
        socket.on('player-joined', handlePlayerJoined);
        socket.on('player-left', handlePlayerLeft);
        socket.on('connect_error', handleConnectError);
        socket.on('disconnect', handleDisconnect);
        socket.on('room-presence', handleRoomPresence);

        socket.connect();

        return () => {
            socket.off('connect', handleConnect);
            socket.off('room-joined', handleRoomJoined);
            socket.off('player-joined', handlePlayerJoined);
            socket.off('player-left', handlePlayerLeft);
            socket.off('connect_error', handleConnectError);
            socket.off('disconnect', handleDisconnect);
            socket.off('room-presence', handleRoomPresence);

            socket.disconnect();
        };
    }, [roomCode]);

    if (loading) {
        return (
            <div className="room-loading">
                Loading your game room...
            </div>
        );
    }

    if (error) {
        return (
            <div className="room-error">
                {error}
            </div>
        );
    }

    const onlineCount = onlineUserIds.length;

    return (
        <div className="game-room">

            {/* NAVBAR */}
            <Navbar />

            <main className="game-room-content">

                {/* ROOM HEADER */}
                <div className="room-header">
                    <div>
                        <h1>Collaborative Game Room</h1>
                        <p>Solve together. Think together. Win together.</p>
                    </div>

                    <div className={`connection-status ${
                        socketStatus === 'Connected' ? 'connected' : 'disconnected'
                    }`}>
                        <span className="status-dot"></span>
                        {socketStatus}
                    </div>
                </div>

                {/* ROOM INFORMATION */}
                <div className="room-info-grid">

                    <div className="info-card">
                        <span className="info-label">ROOM CODE</span>
                        <h2 className="info-value">{room?.roomCode || roomCode}</h2>
                    </div>

                    <div className="info-card">
                        <span className="info-label">ROOM STATUS</span>
                        <h2 className="info-value">
                            {room?.status || 'WAITING'}
                        </h2>
                    </div>

                    <div className="info-card">
                        <span className="info-label">PLAYERS ONLINE</span>
                        <h2 className="info-value">
                            {onlineCount}
                            <span className="player-total">
                                {' '}/ {members.length}
                            </span>
                        </h2>
                    </div>

                </div>

                {/* PUZZLE INFORMATION */}
                {puzzle && (
                    <div className="puzzle-info-card">
                        <div>
                            <h2>{puzzle.title}</h2>
                            <p>
                                Work together to complete this puzzle.
                            </p>
                        </div>

                        <div className="puzzle-meta">
                            <span>{puzzle.difficulty || 'EASY'}</span>
                            <span>{puzzle.totalPieces || 36} Pieces</span>
                        </div>
                    </div>
                )}

                {/* GAME CONTENT */}
                <div className="game-content-layout">

                    {/* PUZZLE BOARD */}
                    <section className="board-section" id="puzzle-board">
                        <div className="section-heading">
                            <div>
                                <h2>Puzzle Board</h2>
                                <p>Drag and swap pieces to solve the puzzle.</p>
                            </div>
                        </div>

                        <div className="board-container">
                            <PuzzleBoard roomCode={roomCode} />
                        </div>
                    </section>

                    {/* PLAYERS SIDEBAR */}
                    <aside className="players-section" id="players">
                        <div className="players-heading">
                            <div>
                                <h2>Players</h2>
                                <p>Room participants</p>
                            </div>

                            <span className="online-badge">
                                {onlineCount} Online
                            </span>
                        </div>

                        <div className="players-list">
                            {members.length === 0 ? (
                                <p className="empty-players">
                                    No players found.
                                </p>
                            ) : (
                                members.map((member, index) => {
                                    const user = member.user || {};
                                    const userId = member.userId || user.id;

                                    const isOnline = onlineUserIds.some(
                                        id => String(id) === String(userId)
                                    );

                                    const displayName =
                                        user.name ||
                                        user.username ||
                                        `Player ${index + 1}`;

                                    return (
                                        <div
                                            className="player-item"
                                            key={userId || member.id || index}
                                        >
                                            <div className="player-avatar">
                                                {displayName.charAt(0).toUpperCase()}
                                            </div>

                                            <div className="player-details">
                                                <span className="player-name">
                                                    {displayName}
                                                </span>

                                                <span className={`player-status ${
                                                    isOnline ? 'online' : 'offline'
                                                }`}>
                                                    {isOnline ? 'Online' : 'Offline'}
                                                </span>
                                            </div>

                                            <span className={`player-status-dot ${
                                                isOnline ? 'online' : 'offline'
                                            }`}></span>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </aside>

                </div>

            </main>
        </div>
    );
}

export default GameRoom;