import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load backend/.env first, then root .env as fallback
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const parsePort = (value: string | undefined, fallback: number): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

const parseOrigins = (value: string | undefined): string[] => {
  if (!value) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'];
  }
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parsePort(process.env.PORT, 4000),
  corsOrigins: parseOrigins(process.env.CORS_ORIGINS),

  // Judge0 configuration
  judge0ApiUrl: (process.env.JUDGE0_API_URL ?? '').replace(/\/+$/, ''),
  judge0ApiKey: process.env.JUDGE0_API_KEY ?? '',
  judge0ApiHost: process.env.JUDGE0_API_HOST ?? '',
  judge0AuthToken: process.env.JUDGE0_AUTH_TOKEN ?? '',
  judge0PythonId: parsePort(process.env.JUDGE0_PYTHON_ID, 71),
  judge0JavaId: parsePort(process.env.JUDGE0_JAVA_ID, 62),
  judge0CppId: parsePort(process.env.JUDGE0_CPP_ID, 54),
  judge0PollIntervalMs: parsePort(process.env.JUDGE0_POLL_INTERVAL_MS, 700),
  judge0TimeoutMs: parsePort(process.env.JUDGE0_TIMEOUT_MS, 15000),

  // Firebase Admin configuration
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID ?? '',
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? '',
  firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY ?? '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n'),
  firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '',
  googleApplicationCredentials: process.env.GOOGLE_APPLICATION_CREDENTIALS ?? '',
} as const;

export const isJudge0Configured = (): boolean => {
  if (!env.judge0ApiUrl) return false;
  // If using RapidAPI endpoint, an API key is required
  if (env.judge0ApiUrl.includes('rapidapi.com') && !env.judge0ApiKey) {
    return false;
  }
  return true;
};

export const isFirebaseAdminConfigured = (): boolean => {
  if (env.firebaseServiceAccountJson) return true;
  if (env.googleApplicationCredentials) return true;
  if (env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey) return true;
  return false;
};
