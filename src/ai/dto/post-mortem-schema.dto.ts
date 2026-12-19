import { z } from 'zod';

export const PostMortemSchema = z.object({
  executiveSummary: z
    .string()
    .describe(
      'A brief, high-level summary of the incident and its resolution.',
    ),
  rootCause: z
    .string()
    .describe('The definitive technical root cause, based on evidence.'),
  impact: z
    .string()
    .describe(
      'The business or user impact (e.g., error rates, affected services, duration).',
    ),
  timelineSummary: z
    .string()
    .describe(
      'A concise narrative of how the incident unfolded, from detection to resolution.',
    ),
  actionItems: z
    .array(z.string())
    .describe('3-5 concrete, actionable steps to prevent recurrence.'),
});

export type PostMortem = z.infer<typeof PostMortemSchema>;
