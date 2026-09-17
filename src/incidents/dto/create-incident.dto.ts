import {z} from 'zod';

export const CreateIncidentDtoSchema = z.object({
    title: z.string().min(1, 'Title is required').max(200, 'Title is too long'),
    description: z.string().max(2000, 'Description is too long').optional(),
    severity: z.enum(['LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL']).default('LOW'),
  organizationId: z.string().uuid('Invalid Organization ID'),
})

export type CreateIncidentDto = z.infer<typeof CreateIncidentDtoSchema>