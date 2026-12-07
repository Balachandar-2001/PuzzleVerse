import React, { useState, useEffect, useRef } from 'react';
import socket from '../services/socket';
import './PuzzleBoard.css';

const GRID_SIZE = 6;
const IMAGE_URL = '/puzzles/level-1.jpg';

function shufflePieces(seed = 'puzzleverse') {
    const shuffled = Array.from(
        { length: GRID_SIZE * GRID_SIZE },
        (_, index) => ({ id: index })
    );

    let randomSeed = 0;

    for (let i = 0; i < seed.length; i++) {
        randomSeed = (randomSeed * 31 + seed.charCodeAt(i)) >>> 0;
    }

    const random = () => {
        randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
        return randomSeed / 4294967296;
    };

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));

        [shuffled[i], shuffled[j]] = [
            shuffled[j],
            shuffled[i]
        ];
    }

    if (shuffled.every((piece, index) => piece.id === index)) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }

    return shuffled;
}

function PuzzleBoard({ roomCode }) {
    const [pieces, setPieces] = useState(
        () => shufflePieces(roomCode)
    );

    const [showReference, setShowReference] = useState(false);
    const boardRef = useRef(null);

    const [remoteCursors, setRemoteCursors] = useState({});

    const cursorColors = [
        '#F87171',
        '#34D399',
        '#60A5FA',
        '#FBBF24',
        '#C084FC',
        '#FB923C'
    ];

    const getCursorColor = (id) => {
        const index = Math.abs(Number(id)) % cursorColors.length;
        return cursorColors[index];
    };

    // Track local mouse movement and broadcast cursor position
    const handleMouseMove = (event) => {
        if (!boardRef.current || !roomCode || !socket.connected) return;

        const rect = boardRef.current.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        if (x < 0 || x > 1 || y < 0 || y > 1) return;

        socket.emit('cursor-move', {
            roomCode: roomCode.toUpperCase(),
            x,
            y
        });
    };

    const handleBoardDragOver = (event) => {
        if (!boardRef.current || !roomCode || !socket.connected) return;

        const rect = boardRef.current.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        if (x < 0 || x > 1 || y < 0 || y > 1) return;

        socket.emit('cursor-move', {
            roomCode: roomCode.toUpperCase(),
            x,
            y
        });
    };

    // Receive cursor positions from other players
    useEffect(() => {
        const handleRemoteCursor = (data) => {
            setRemoteCursors(previous => ({
                ...previous,
                [data.userId]: {
                    ...data,
                    color: getCursorColor(data.userId)
                }
            }));
        };

        const handleCursorLeft = (data) => {
            setRemoteCursors(previous => {
                const updated = { ...previous };
                delete updated[data.userId];
                return updated;
            });
        };

        socket.on('remote-cursor', handleRemoteCursor);
        socket.on('cursor-left', handleCursorLeft);

        return () => {
            socket.off('remote-cursor', handleRemoteCursor);
            socket.off('cursor-left', handleCursorLeft);
        };
    }, []);

    // Listen for puzzle updates from other players
    useEffect(() => {
        if (!roomCode) return;

        const handlePuzzleUpdate = (data) => {
            if (!Array.isArray(data.pieces) || data.pieces.length !== 36) {
                return;
            }

            console.log('Received puzzle update from another player');

            setPieces(
                data.pieces.map(id => ({ id }))
            );
        };

        socket.on('puzzle-state-updated', handlePuzzleUpdate);

        return () => {
            socket.off('puzzle-state-updated', handlePuzzleUpdate);
        };
    }, [roomCode]);

    // Send updated puzzle arrangement to other players
    const broadcastPuzzleUpdate = (updatedPieces) => {
        if (!roomCode || !socket.connected) return;

        socket.emit('puzzle-move', {
            roomCode: roomCode.toUpperCase(),
            pieces: updatedPieces.map(piece => piece.id)
        });
    };

    const handleDragStart = (event, piece) => {
        event.dataTransfer.setData('text/plain', String(piece.id));
        event.dataTransfer.effectAllowed = 'move';
    };

    const handleDrop = (event, targetPiece) => {
        event.preventDefault();

        const draggedId = Number(
            event.dataTransfer.getData('text/plain')
        );

        if (draggedId === targetPiece.id) return;

        const updatedPieces = [...pieces];

        const draggedIndex = updatedPieces.findIndex(
            piece => piece.id === draggedId
        );

        const targetIndex = updatedPieces.findIndex(
            piece => piece.id === targetPiece.id
        );

        if (draggedIndex === -1 || targetIndex === -1) return;

        [
            updatedPieces[draggedIndex],
            updatedPieces[targetIndex]
        ] = [
                updatedPieces[targetIndex],
                updatedPieces[draggedIndex]
            ];

        setPieces(updatedPieces);

        // Synchronize the move with other players
        broadcastPuzzleUpdate(updatedPieces);
    };

    const completed = pieces.every(
        (piece, index) => piece.id === index
    );

    const handleShuffle = () => {
        const updatedPieces = shufflePieces(roomCode);

        setPieces(updatedPieces);

        // Synchronize shuffle with other players
        broadcastPuzzleUpdate(updatedPieces);
    };

    return (
        <div className="puzzle-container">

            {/* Reference Image */}
            <div className="reference-section">

                <div className="reference-heading">
                    <div>
                        <h3>🖼️ Original Picture</h3>
                        <p>Use this image as your reference while solving.</p>
                    </div>

                    <button
                        className="reference-button"
                        onClick={() => setShowReference(!showReference)}
                    >
                        {showReference ? 'Hide Preview' : 'View Original'}
                    </button>
                </div>

                {showReference && (
                    <div className="reference-preview">
                        <img
                            src={IMAGE_URL}
                            alt="Original puzzle reference"
                        />
                    </div>
                )}

                <div className="reference-thumbnail">
                    <img
                        src={IMAGE_URL}
                        alt="Puzzle reference thumbnail"
                    />
                    <span>Reference Image</span>
                </div>

            </div>

            {/* Puzzle Board */}
            <div className="board-heading">
                <h3>Arrange the Pieces</h3>
                <span>6 × 6 Grid · 36 Pieces</span>
            </div>

            <div
                className="puzzle-board"
                ref={boardRef}
                onMouseMove={handleMouseMove}
                onDragOver={handleBoardDragOver}
            >
                {pieces.map((piece) => (
                    <div
                        key={piece.id}
                        className="puzzle-piece"
                        draggable
                        onDragStart={(event) => handleDragStart(event, piece)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => handleDrop(event, piece)}
                        style={{
                            backgroundImage: `url("${IMAGE_URL}")`,
                            backgroundSize: `${GRID_SIZE * 100}% ${GRID_SIZE * 100}%`,
                            backgroundPosition: `${(piece.id % GRID_SIZE) * 20
                                }% ${Math.floor(piece.id / GRID_SIZE) * 20
                                }%`
                        }}
                    />
                ))}

                {/* Remote Player Cursors */}
                {Object.values(remoteCursors).map((cursor) => (
                    <div
                        key={cursor.userId}
                        className="remote-cursor"
                        style={{
                            left: `${cursor.x * 100}%`,
                            top: `${cursor.y * 100}%`,
                            '--cursor-color': cursor.color
                        }}
                    >
                        <span className="remote-cursor-icon">➤</span>

                        <span className="remote-cursor-name">
                            {cursor.name}
                        </span>
                    </div>
                ))}
            </div>

            <div className="puzzle-controls">
                <span>Total Pieces: {pieces.length}</span>

                <button
                    className="shuffle-button"
                    onClick={handleShuffle}
                >
                    🔀 Shuffle
                </button>
            </div>

            {completed && (
                <div className="completed-message">
                    🎉 Congratulations! Puzzle Completed!
                </div>
            )}

        </div>
    );
}

export default PuzzleBoard;