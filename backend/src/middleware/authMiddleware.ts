import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export const authenticateToken = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;

        const token = authHeader?.startsWith('Bearer ')
            ? authHeader.slice(7)
            : null;

        if (!token) {
            return res.status(401).json({
                message: 'Access denied. Token required.'
            });
        }

        const secret = process.env.JWT_SECRET;

        if (!secret) {
            throw new Error('JWT_SECRET is not configured');
        }

        const decoded = jwt.verify(token, secret);

        if (
            typeof decoded === 'string' ||
            typeof decoded.userId !== 'number'
        ) {
            return res.status(401).json({
                message: 'Invalid token payload'
            });
        }

        res.locals.userId = decoded.userId;

        next();

    } catch {
        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }
};