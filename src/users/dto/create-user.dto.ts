import { z } from 'zod';

export const CreateUserDtoSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name is too long')
    .optional(),
  role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
  organizationId: z.string().uuid('Invalid Organization ID'),
});

export type CreateUserDto = z.infer<typeof CreateUserDtoSchema>;
