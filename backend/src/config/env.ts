import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  databasePath: string;
  corsOrigin: string;
  adminEmail: string;
  adminPassword: string;
}

export function loadEnv(): EnvConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-ticket-booking-secret',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    databasePath: path.resolve(process.env.DATABASE_PATH ?? './data/ticket_booking.db'),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@ticketbooking.com',
    adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@123',
  };
}
