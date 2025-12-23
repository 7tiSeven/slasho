/**
 * Application Configuration
 * Loads and validates environment variables
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env file
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Get required environment variable or throw
 */
function getEnvRequired(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

/**
 * Get optional environment variable with default
 */
function getEnvOptional(key: string, defaultValue: string): string {
  return process.env[key] || defaultValue;
}

export const config = {
  // Server
  port: parseInt(getEnvOptional('API_PORT', '3001'), 10),
  nodeEnv: getEnvOptional('NODE_ENV', 'development'),

  // CORS
  corsOrigin: getEnvOptional('CORS_ORIGIN', 'http://localhost:3000'),

  // Database
  databaseUrl: getEnvOptional('DATABASE_URL', 'postgresql://echo:echo@localhost:5432/echo'),

  // File Storage
  dataDir: path.resolve(__dirname, '..', getEnvOptional('DATA_DIR', './data')),

  // OpenAI (optional for stub mode)
  openaiApiKey: process.env['OPENAI_API_KEY'] || '',

  // Limits
  maxFileSizeMb: parseInt(getEnvOptional('MAX_FILE_SIZE_MB', '100'), 10),
  maxJsonSizeMb: parseInt(getEnvOptional('MAX_JSON_SIZE_MB', '10'), 10),
} as const;

// Validate configuration
export function validateConfig(): void {
  if (config.port < 1 || config.port > 65535) {
    throw new Error('API_PORT must be between 1 and 65535');
  }

  if (!config.databaseUrl.startsWith('postgresql://') && !config.databaseUrl.startsWith('postgres://')) {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection string');
  }
}

export default config;
