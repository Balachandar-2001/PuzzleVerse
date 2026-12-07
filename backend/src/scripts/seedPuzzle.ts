import db from '../config/database.js';

async function seedPuzzle() {
    try {
        // Check whether Level 1 already exists
        const existingPuzzle = await db.orm.public.Puzzle
            .where({ level: 1 })
            .first();

        if (existingPuzzle) {
            console.log('Level 1 puzzle already exists:', existingPuzzle);
            return;
        }

        // Create the first puzzle
        const puzzle = await db.orm.public.Puzzle.create({
            title: 'The First Challenge',
            level: 1,
            imageUrl: '/puzzles/level-1.jpg',
            totalPieces: 36,
            difficulty: 'EASY',
            isActive: true
        });

        console.log('Puzzle created successfully:', puzzle);

    } catch (error) {
        console.error('Puzzle seeding failed:', error);
        process.exitCode = 1;
    } finally {
        await db.close();
    }
}

seedPuzzle();