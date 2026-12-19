import { z } from 'zod';

export const CreateOrganizationDtoSchema = z.object({
  name: z
    .string()
    .min(1, 'Organization name is required')
    .max(100, 'Name is to be maximum 100 characters.'),
});

export type CreateOrganizationDto = z.infer<typeof CreateOrganizationDtoSchema>;
