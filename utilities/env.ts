import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function stripTrailingSlashes(value: string): string {
  return value.replace(/\/+$/, '');
}

function ensureLeadingSlash(value: string): string {
  return value.startsWith('/') ? value : `/${value}`;
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  return value.trim().toLowerCase() === 'true';
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export interface EnvConfig {
  baseUrl: string;
  apiBasePath: string;
  webBasePath: string;
  headless: boolean;
  workers: number;
  warmupTimeoutMs: number;
}

export const ENV: EnvConfig = {
  baseUrl: stripTrailingSlashes(
    process.env.BASE_URL ?? 'https://spartan-app-new-nonsecure.onrender.com',
  ),
  apiBasePath: stripTrailingSlashes(
    ensureLeadingSlash(process.env.API_BASE_PATH ?? '/api/v2'),
  ),
  webBasePath: stripTrailingSlashes(
    ensureLeadingSlash(process.env.WEB_BASE_PATH ?? '/web/v2'),
  ),
  headless: parseBoolean(process.env.HEADLESS, true),
  workers: parsePositiveInt(process.env.WORKERS, 2),
  warmupTimeoutMs: parsePositiveInt(process.env.WARMUP_TIMEOUT_MS, 60_000),
};
