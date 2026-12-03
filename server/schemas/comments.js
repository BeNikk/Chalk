// What a new comment must look like. New to Zod? See docs/help/validation.md

import { z } from 'zod';

const MAX_ID = 2147483647;

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Write a comment first.')
    .max(1000, 'Comments can be at most 1000 characters.'),
  parentId: z
    .number()
    .int('Invalid parent comment.')
    .positive('Invalid parent comment.')
    .max(MAX_ID, 'Invalid parent comment.')
    .nullable()
    .optional(),
});
