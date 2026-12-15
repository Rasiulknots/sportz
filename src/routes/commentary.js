
import { Router } from 'express';
import { desc, eq } from 'drizzle-orm';

import { db } from '../db/db.js';
import { commentary } from '../db/schema.js';

import { matchIdParamSchema } from '../validation/matches.js';
import { listCommentaryQuerySchema } from '../validation/commentary.js';
import { createCommentarySchema } from '../validation/commentary.js';

export const commentaryRouter = Router({ mergeParams: true });

const MAX_LIMIT = 100;

// GET /matches/:id/commentary
commentaryRouter.get('/', async (req, res) => {
    // Validate route parameters
    const parsedParams = matchIdParamSchema.safeParse(req.params);

    if (!parsedParams.success) {
        return res.status(400).json({
            error: 'Invalid match ID',
            details: parsedParams.error.issues,
        });
    }

    // Validate query parameters
    const parsedQuery = listCommentaryQuerySchema.safeParse(req.query);

    if (!parsedQuery.success) {
        return res.status(400).json({
            error: 'Invalid query parameters',
            details: parsedQuery.error.issues,
        });
    }

    const matchId = parsedParams.data.id;
    const limit = Math.min(
        parsedQuery.data.limit ?? MAX_LIMIT,
        MAX_LIMIT
    );

    try {
        const data = await db
            .select()
            .from(commentary)
            .where(eq(commentary.matchId, matchId))
            .orderBy(desc(commentary.createdAt))
            .limit(limit);

        return res.status(200).json({
            data,
        });

    } catch (error) {
        console.error('Failed to fetch commentary:', error);

        return res.status(500).json({
            error: 'Failed to fetch commentary',
        });
    }
});


commentaryRouter.post('/', async (req, res) => {
    const parsedParams = matchIdParamSchema.safeParse(req.params);
    const parsedBody = createCommentarySchema.safeParse(req.body);

    if (!parsedParams.success) {
        return res.status(400).json({
            error: 'Invalid match ID',
            details: parsedParams.error.issues,
        });
    }

    if (!parsedBody.success) {
        return res.status(400).json({
            error: 'Invalid payload',
            details: parsedBody.error.issues,
        });
    }

    const matchId = parsedParams.data.id;

    try {
        const [event] = await db
            .insert(commentary)
            .values({
                matchId,
                ...parsedBody.data,
            })
            .returning();

        res.app.locals.broadcastCommentary?.(matchId, event);

        return res.status(201).json({
            message: 'Commentary created successfully',
            data: event,
        });
    } catch (error) {
        console.error('Failed to create commentary:', error);

        return res.status(500).json({
            error: 'Failed to create commentary',
        });
    }
});