import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import API from '../services/api';

function ProtectedRoute({ children }) {
    const [isAuthenticated, setIsAuthenticated] = useState(null);

    useEffect(() => {
        const verifyToken = async () => {
            const token = localStorage.getItem('token');

            if (!token) {
                setIsAuthenticated(false);
                return;
            }

            try {
                await API.get('/auth/me');
                setIsAuthenticated(true);
            } catch (error) {
                localStorage.removeItem('token');
                setIsAuthenticated(false);
            }
        };

        verifyToken();
    }, []);

    if (isAuthenticated === null) {
        return <div style={{ color: 'white', textAlign: 'center', padding: '50px' }}>
            Verifying authentication...
        </div>;
    }

    return isAuthenticated
        ? children
        : <Navigate to="/login" replace />;
}

export default ProtectedRoute;