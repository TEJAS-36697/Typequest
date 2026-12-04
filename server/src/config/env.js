import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'typequest-dev-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  newsProvider: (process.env.NEWS_PROVIDER || 'curated').toLowerCase(),
  newsApiKey: process.env.NEWS_API_KEY || '',
  newsRefreshMinutes: Number(process.env.NEWS_REFRESH_INTERVAL_MINUTES) || 10,
  newsCountry: process.env.NEWS_COUNTRY || 'in',
};
