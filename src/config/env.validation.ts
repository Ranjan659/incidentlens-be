import {z} from 'zod';

export const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().positive().default(3000),
    HOST: z.string().default('0.0.0.0'),

    // Database (Required for prisma + Neon)
    DATABASE_URL : z.string().url().startsWith('postgresql://', 'DATABASE_URL must be a valid postgres URL'),
    DIRECT_URL : z.string().url().startsWith('postgresql://', 'DIRECT_URL must be a valid postgres URL')
})

export type EnvConfig = z.infer<typeof envSchema>
