import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../services/api';
import './Auth.css';

function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (event) => {
        event.preventDefault();
        setError('');

        try {
            setLoading(true);

            const response = await API.post('/auth/login', {
                email,
                password
            });

            const token = response.data.token;

            localStorage.setItem('token', token);

            navigate('/dashboard');

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Invalid email or password.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-brand">
                <span className="brand-icon">🧩</span>
                <span>PuzzleVerse</span>
            </div>

            <div className="auth-card">
                <div className="auth-icon">🎮</div>

                <h1>Welcome Back!</h1>

                <p className="auth-subtitle">
                    Your next puzzle adventure awaits.
                </p>

                <form onSubmit={handleLogin}>
                    <label>Email Address</label>

                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    {error && (
                        <p className="auth-error">{error}</p>
                    )}

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={loading}
                    >
                        {loading ? 'Signing In...' : 'Sign In →'}
                    </button>
                </form>

                <p className="auth-switch">
                    Don't have an account?
                    <Link to="/register"> Create Account</Link>
                </p>
            </div>

            <p className="auth-footer">
                Solve Together. Think Together. Win Together.
            </p>
        </div>
    );
}

export default Login;