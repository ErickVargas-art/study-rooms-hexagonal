import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const OWNER_NAME = 'Erick Vargas Romero';

export interface AppConfig {
  repository: 'file' | 'memory';
  dataFile: string;
  notifier: 'console' | 'file';
  notificationLog: string;
  clock: 'system' | 'fixed';
  fixedNow: string;
}

/** Reads which adapters to use from environment variables (or a .env file). */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  if (env === process.env && existsSync('.env')) process.loadEnvFile('.env');
  return {
    repository: oneOf(env.REPOSITORY, ['file', 'memory'], 'file'),
    dataFile: resolve(env.DATA_FILE ?? 'data/study-rooms.json'),
    notifier: oneOf(env.NOTIFIER, ['console', 'file'], 'console'),
    notificationLog: resolve(env.NOTIFICATION_LOG ?? 'logs/notifications.log'),
    clock: oneOf(env.CLOCK, ['system', 'fixed'], 'system'),
    fixedNow: env.FIXED_NOW ?? '2026-12-03T08:00',
  };
}

function oneOf<T extends string>(value: string | undefined, allowed: T[], fallback: T): T {
  if (value === undefined || value === '') return fallback;
  if ((allowed as string[]).includes(value)) return value as T;
  throw new Error(`Valor de configuración inválido "${value}". Use: ${allowed.join(' | ')}.`);
}
