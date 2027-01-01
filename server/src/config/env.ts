import os from 'os';
import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Load from server/.env first, then fallback to root .env
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const isVercel = Boolean(process.env.VERCEL);

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGODB_URI: z.string().optional().default(''),
  USE_IN_MEMORY_DB: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  JWT_SECRET: z.string().min(8).default('careerpilot-dev-secret-change-in-production-32chars'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  MAX_FILE_SIZE: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  UPLOAD_DIR: z
    .string()
    .default(isVercel ? path.join(os.tmpdir(), 'careerpilot-uploads') : path.resolve(__dirname, '../../uploads')),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
  SEED_DEMO_DATA: z
    .string()
    .optional()
    .transform((v) => v !== 'false' && v !== '0'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isVercel,
  isInMemoryDb:
    parsed.data.NODE_ENV === 'test' ||
    (!isVercel &&
      (parsed.data.USE_IN_MEMORY_DB ||
        (!parsed.data.MONGODB_URI && parsed.data.NODE_ENV !== 'production'))),
};
