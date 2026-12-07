import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import API from '../services/api';
import './Navbar.css';

function Navbar() {
    const [user, setUser] = useState(null);

    const navigate = useNavigate();
    const location = useLocation();

    const isGameRoom = location.pathname.startsWith('/room/');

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

    const scrollToSection = (id) => {
        const element = document.getElementById(id);

        if (element) {
            element.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    };

    return (
        <header className="navbar">
            <Link to="/dashboard" className="brand">
                <span className="brand-icon">🧩</span>
                <span>
                    Puzzle<span className="brand-highlight">Verse</span>
                </span>
            </Link>

            <nav className="nav-links">
                {isGameRoom ? (
                    <>
                        <button onClick={() => scrollToSection('puzzle-board')}>
                            Play
                        </button>

                        <button onClick={() => scrollToSection('players')}>
                            Players
                        </button>

                        <button onClick={() => scrollToSection('collaborate')}>
                            Collaborate
                        </button>
                    </>
                ) : (
                    <>
                        <button onClick={() => scrollToSection('game')}>
                            Play
                        </button>

                        <button onClick={() => scrollToSection('players')}>
                            Players
                        </button>

                        <button onClick={() => scrollToSection('about')}>
                            About
                        </button>
                    </>
                )}
            </nav>

            <div className="profile">
                <div className="profile-avatar">
                    {user?.name?.charAt(0).toUpperCase() || 'P'}
                </div>

                <span>{user?.name || 'Loading...'}</span>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </div>
        </header>
    );
}

export default Navbar;