import { Router } from 'express';

import {
  createRoom,
  joinRoom,
  getRoomDetails
} from '../controllers/roomController.js';

import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

// Create a game room
router.post('/', authenticateToken, createRoom);

// Join an existing game room
router.post('/join', authenticateToken, joinRoom);

// Get room details
router.get('/:roomCode', authenticateToken, getRoomDetails);

export default router;