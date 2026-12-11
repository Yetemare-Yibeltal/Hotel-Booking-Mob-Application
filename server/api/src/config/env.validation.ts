import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  PORT: z.coerce.number().int().positive().default(4000),

  CORS_ORIGINS: z.string().default(''),

  DATABASE_URL: z.string().startsWith('postgres'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must have at least 32 characters'),

  ACCESS_TOKEN_MINUTES: z.coerce.number().int().positive().default(15),

  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(30),

  // Password reset email configuration.
  RESEND_API_KEY: z.string().optional(),

  EMAIL_FROM: z.string().email().optional(),

  APP_PUBLIC_URL: z.string().url().default('http://localhost:3001'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    throw new Error(`Environment validation failed: ${result.error.message}`);
  }

  return result.data;
}
