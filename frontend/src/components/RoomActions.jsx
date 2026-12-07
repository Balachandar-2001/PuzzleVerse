import React, { useState } from 'react';
import API from '../services/api';
import { useNavigate } from 'react-router-dom';
import './RoomActions.css';

function RoomActions() {
    const [roomCode, setRoomCode] = useState('');
    const [createdRoom, setCreatedRoom] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    // Create a new game room
    const handleCreateRoom = async () => {
        try {
            setLoading(true);
            setError('');
            setMessage('');

            console.log('Creating room...');

            const response = await API.post('/rooms');

            console.log('Create Room API Response:', response.data);

            const newRoomCode = response.data.room.roomCode;

            setCreatedRoom(newRoomCode);
            setMessage('Room created successfully!');

            console.log('Created Room Code:', newRoomCode);
            console.log('Navigating to:', `/room/${newRoomCode}`);

            navigate(`/room/${newRoomCode}`);

        } catch (err) {
            console.error('Create Room Error:', err);

            setError(
                err.response?.data?.message ||
                'Unable to create room.'
            );
        } finally {
            setLoading(false);
        }
    };

    // Join an existing game room
    const handleJoinRoom = async () => {
        try {
            setLoading(true);
            setError('');
            setMessage('');

            const normalizedRoomCode = roomCode.trim().toUpperCase();

            console.log('Joining room:', normalizedRoomCode);

            const response = await API.post('/rooms/join', {
                roomCode: normalizedRoomCode
            });

            console.log('Join Room API Response:', response.data);

            setMessage(
                response.data.message ||
                'Successfully joined the room!'
            );

            console.log('Navigating to:', `/room/${normalizedRoomCode}`);

            navigate(`/room/${normalizedRoomCode}`);

        } catch (err) {
            console.error('Join Room Error:', err);

            setError(
                err.response?.data?.message ||
                'Unable to join room. Please check the room code.'
            );
        } finally {
            setLoading(false);
        }
    };

    // Copy the created room code
    const copyRoomCode = async () => {
        try {
            await navigator.clipboard.writeText(createdRoom);
            setMessage('Room code copied!');
        } catch {
            setError('Unable to copy room code.');
        }
    };

    return (
        <div className="room-actions">

            <div className="room-action-card create-room">
                <div className="room-action-icon">🎮</div>

                <h2>Create a New Room</h2>

                <p>
                    Start a puzzle and invite your friends to collaborate.
                </p>

                <button
                    className="room-create-button"
                    onClick={handleCreateRoom}
                    disabled={loading}
                >
                    {loading ? 'Please wait...' : '+ Create Room'}
                </button>

                {createdRoom && (
                    <div className="created-room-info">
                        <p>Your Room Code</p>

                        <div className="room-code-display">
                            <strong>{createdRoom}</strong>

                            <button onClick={copyRoomCode}>
                                Copy
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="room-action-card join-room">
                <div className="room-action-icon">🤝</div>

                <h2>Join a Room</h2>

                <p>
                    Have a room code? Enter it and join your friends.
                </p>

                <input
                    type="text"
                    placeholder="Enter room code"
                    value={roomCode}
                    onChange={(e) =>
                        setRoomCode(e.target.value.toUpperCase())
                    }
                />

                <button
                    className="room-join-button"
                    onClick={handleJoinRoom}
                    disabled={loading || !roomCode.trim()}
                >
                    {loading ? 'Joining...' : 'Join Room →'}
                </button>
            </div>

            {message && (
                <p className="room-success">{message}</p>
            )}

            {error && (
                <p className="room-error">{error}</p>
            )}

        </div>
    );
}

export default RoomActions;