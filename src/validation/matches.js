import { z } from 'zod';

// Match status constants
export const MATCH_STATUS = {
  SCHEDULED: 'scheduled',
  LIVE: 'live',
  FINISHED: 'finished',
};

// List matches query validation
export const listMatchesQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).optional(),
});

// Match ID parameter validation
export const matchIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// Create match validation
export const createMatchSchema = z
  .object({
    sport: z.string().trim().min(1, 'Sport is required'),

    homeTeam: z.string().trim().min(1, 'Home team is required'),

    awayTeam: z.string().trim().min(1, 'Away team is required'),

    startTime: z
      .string()
      .refine((value) => !Number.isNaN(Date.parse(value)), {
        message: 'Start time must be a valid ISO date string',
      }),

    endTime: z
      .string()
      .refine((value) => !Number.isNaN(Date.parse(value)), {
        message: 'End time must be a valid ISO date string',
      }),

    homeScore: z.coerce.number().int().nonnegative().optional(),

    awayScore: z.coerce.number().int().nonnegative().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      !Number.isNaN(Date.parse(data.startTime)) &&
      !Number.isNaN(Date.parse(data.endTime)) &&
      new Date(data.endTime) <= new Date(data.startTime)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['endTime'],
        message: 'End time must be after start time',
      });
    }
  });

// Update match score validation
export const updateScoreSchema = z.object({
  homeScore: z.coerce.number().int().nonnegative(),
  awayScore: z.coerce.number().int().nonnegative(),
});
