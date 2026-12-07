import { Router } from 'express';
import { register, login } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import db from '../config/database.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await db.orm.public.User
            .where({ id: res.locals.userId })
            .first();

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.json({
            message: 'Authentication successful',
            user: {
                id: user.id,
                name: user.name,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Profile fetch error:', error);

        res.status(500).json({
            message: 'Unable to fetch user profile'
        });
    }
});

export default router;