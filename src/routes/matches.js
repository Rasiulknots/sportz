
import { Router } from 'express';
import { desc } from 'drizzle-orm';

import { db } from '../db/db.js';
import { matches } from '../db/schema.js';

import {
    createMatchSchema,
    listMatchesQuerySchema,
} from '../validation/matches.js';

import { getMatchStatus } from '../utils/match-status.js';

export const matchRouter = Router();

// GET /matches
matchRouter.get('/', async (req, res) => {
    const parsed = listMatchesQuerySchema.safeParse(req.query);

    if (!parsed.success) {
        return res.status(400).json({
            error: 'Invalid payload',
            details: parsed.error.issues,
        });
    }

    const limit = parsed.data.limit ?? 50;

    try {
        const data = await db
            .select()
            .from(matches)
            .orderBy(desc(matches.startTime))
            .limit(limit);

        return res.status(200).json({ data });

    } catch (e) {
        console.error('Failed to list matches:', e);

        return res.status(500).json({
            error: 'Failed to list matches.',
        });
    }
});

// POST /matches
matchRouter.post('/', async (req, res) => {
    const parsed = createMatchSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            error: 'Invalid payload',
            details: parsed.error.issues,
        });
    }

    const { startTime, endTime, homeScore, awayScore } = parsed.data;

    try {
        const [event] = await db
            .insert(matches)
            .values({
                ...parsed.data,
                startTime: new Date(startTime),
                endTime: new Date(endTime),
                homeScore: homeScore ?? 0,
                awayScore: awayScore ?? 0,
                status: getMatchStatus(startTime, endTime),
            })
            .returning();

        // Broadcast event without affecting database success
        try {
            res.app.locals.broadcastMatchCreated?.(event);
        } catch (broadcastError) {
            console.error(
                'Failed to broadcast match creation:',
                broadcastError
            );
        }

        return res.status(201).json({
            message: 'Match created successfully',
            data: event,
        });

    } catch (e) {
        console.error('Failed to create match:', e);

        return res.status(500).json({
            error: 'Failed to create match',
        });
    }
});
