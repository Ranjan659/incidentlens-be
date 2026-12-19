import { z } from 'zod';

export const CreateIncidentEventDtoSchema = z.object({
  incidentId: z.string().uuid('Invalid incident ID'),
  type: z.enum([
    'STATE_CHANGE',
    'COMMENT',
    'SYSTEM_ALERT',
    'CORRELATION_HINT',
    'POST_MORTEM_UPDATE',
    'AI_HYPOTHESIS',
    'DEPLOYMENT',
  ]),
  actor: z.string().min(1, 'Actor is required'),
  message: z
    .string()
    .min(1, 'Message is required')
    .max(1000, 'Message is too long'),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateIncidentEventDto = z.infer<
  typeof CreateIncidentEventDtoSchema
>;
