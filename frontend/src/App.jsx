import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import PuzzleBoard from './components/PuzzleBoard';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';
import API from './services/api';
import RoomActions from './components/RoomActions';
import GameRoom from './pages/GameRoom';
import Navbar from './components/Navbar';

import './App.css';

function Dashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await API.get('/auth/me');
                setUser(response.data.user);
            } catch (error) {
                console.error('Unable to fetch profile:', error);
            }
        };

        fetchProfile();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/login');
    };

    return (
        <div className="app-container">

            {/* Navigation */}
            <Navbar />

            <RoomActions />

            {/* Main Content */}
            <main className="game-layout">

                <section className="game-section" id="game">

                    <div className="game-heading">
                        <div>
                            <span className="level-badge">
                                LEVEL 01 · EASY
                            </span>

                            <h1>The First Challenge</h1>

                            <p>
                                Solve Together. Think Together. Win Together.
                            </p>
                        </div>

                        <div className="room-status">
                            <span className="status-dot"></span>
                            Room Active
                        </div>
                    </div>

                    <div className="puzzle-card">
                        <PuzzleBoard />
                    </div>

                </section>

                {/* Sidebar */}
                <aside className="game-sidebar">

                    <div className="sidebar-card" id="players">
                        <div className="card-heading">
                            <h3>Players</h3>
                            <span className="online-count">2 Online</span>
                        </div>

                        <div className="player-item">
                            <div className="player-avatar avatar-one">B</div>

                            <div className="player-details">
                                <strong>{user?.name || 'Player One'}</strong>
                                <span>Room Creator</span>
                            </div>

                            <span className="online-dot"></span>
                        </div>

                        <div className="player-item">
                            <div className="player-avatar avatar-two">P</div>

                            <div className="player-details">
                                <strong>Player Two</strong>
                                <span>Collaborator</span>
                            </div>

                            <span className="online-dot"></span>
                        </div>
                    </div>

                    <div className="sidebar-card">
                        <h3>Game Information</h3>

                        <div className="info-row">
                            <span>Difficulty</span>
                            <strong>Easy</strong>
                        </div>

                        <div className="info-row">
                            <span>Total Pieces</span>
                            <strong>36</strong>
                        </div>

                        <div className="info-row">
                            <span>Grid Size</span>
                            <strong>6 × 6</strong>
                        </div>

                        <div className="info-row">
                            <span>Room Code</span>
                            <strong>F0102394</strong>
                        </div>
                    </div>

                    <div className="sidebar-card tip-card">
                        <span className="tip-icon">💡</span>

                        <h3>Pro Tip</h3>

                        <p>
                            Start by identifying the corner and edge pieces.
                            Work together to complete the picture!
                        </p>
                    </div>

                </aside>

            </main>

            <footer className="app-footer" id="about">
                <span>🧩 PuzzleVerse</span>
                <span>Built to solve together.</span>
            </footer>

        </div>
    );
}

function App() {
    return (
        <Routes>

            <Route
                path="/"
                element={<Navigate to="/login" replace />}
            />

            <Route
                path="/login"
                element={<Login />}
            />

            <Route
                path="/register"
                element={<Register />}
            />

            <Route
                path="/dashboard"
                element={
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/room/:roomCode"
                element={
                    <ProtectedRoute>
                        <GameRoom />
                    </ProtectedRoute>
                }
            />

            <Route
                path="*"
                element={<Navigate to="/login" replace />}
            />

        </Routes>
    );
}

export default App;