import {z} from 'zod';

export const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().positive().default(3000),
    HOST: z.string().default('0.0.0.0')
})

export type EnvConfig = z.infer<typeof envSchema>