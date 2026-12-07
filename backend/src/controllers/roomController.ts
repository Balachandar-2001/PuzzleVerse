import type { Request, Response } from 'express';
import db from '../config/database.js';
import { randomBytes } from 'node:crypto';

export const createRoom = async (req: Request, res: Response) => {
  try {
    const userId = res.locals.userId;

    // Check whether Level 1 puzzle exists
    const puzzle = await db.orm.public.Puzzle
      .where({ level: 1 })
      .first();

    if (!puzzle) {
      return res.status(404).json({
        message: 'Puzzle not found'
      });
    }

    // Generate a unique room code
    const roomCode = randomBytes(4).toString('hex').toUpperCase();

    // Create game room
    const room = await db.orm.public.GameRoom.create({
      roomCode,
      status: 'WAITING',
      puzzleId: puzzle.id,
      createdById: userId
    });

    // Add room creator as a member
    await db.orm.public.RoomMember.create({
      roomId: room.id,
      userId
    });

    return res.status(201).json({
      message: 'Game room created successfully',
      room
    });

  } catch (error) {
    console.error('Room creation failed:', error);

    return res.status(500).json({
      message: 'Unable to create game room'
    });
  }
};

export const joinRoom = async (req: Request, res: Response) => {
  try {
    const userId = res.locals.userId;
    const { roomCode } = req.body;

    if (!roomCode) {
      return res.status(400).json({
        message: 'Room code is required'
      });
    }

    // Find the requested room
    const room = await db.orm.public.GameRoom
      .where({ roomCode: roomCode.toUpperCase() })
      .first();

    if (!room) {
      return res.status(404).json({
        message: 'Game room not found'
      });
    }

    if (room.status !== 'WAITING') {
      return res.status(400).json({
        message: 'This game room is not accepting new members'
      });
    }

    // Check whether the user has already joined
    const existingMember = await db.orm.public.RoomMember
      .where({
        roomId: room.id,
        userId
      })
      .first();

    if (existingMember) {
      return res.status(200).json({
        message: 'You are already a member of this room',
        roomCode: room.roomCode
      });
    }

    // Add user to the room
    const member = await db.orm.public.RoomMember.create({
      roomId: room.id,
      userId
    });

    return res.status(201).json({
      message: 'Successfully joined the game room',
      roomCode: room.roomCode,
      member
    });

  } catch (error) {
    console.error('Join room failed:', error);

    return res.status(500).json({
      message: 'Unable to join game room'
    });
  }
};

export const getRoomDetails = async (req: Request, res: Response) => {
  try {
    const roomCode = req.params.roomCode;

    // Validate room code
    if (typeof roomCode !== 'string') {
      return res.status(400).json({
        message: 'Invalid room code'
      });
    }

    // Find game room
    const room = await db.orm.public.GameRoom
      .where({ roomCode: roomCode.toUpperCase() })
      .first();

    if (!room) {
      return res.status(404).json({
        message: 'Game room not found'
      });
    }

    // Fetch room members
    const roomMembers = await db.orm.public.RoomMember
      .where({ roomId: room.id })
      .all();

    // Fetch user details for each member
    const members = await Promise.all(
      roomMembers.map(async (member) => {
        const user = await db.orm.public.User
          .where({ id: member.userId })
          .first();

        return {
          ...member,
          user: user ? {
            id: user.id,
            name: user.name,
            username: user.username
          } : null
        };
      })
    );

    // Fetch puzzle details
    const puzzle = await db.orm.public.Puzzle
      .where({ id: room.puzzleId })
      .first();

    return res.status(200).json({
      message: 'Room details retrieved successfully',
      room,
      puzzle,
      members
    });

  } catch (error) {
    console.error('Get room details failed:', error);

    return res.status(500).json({
      message: 'Unable to retrieve room details'
    });
  }
};