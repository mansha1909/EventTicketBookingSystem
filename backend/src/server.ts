import { loadEnv } from './config/env';
import { createDatabase } from './db/database';
import { seedDatabase } from './db/seed';
import { createApp } from './app';

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  const db = createDatabase(env.databasePath);
  await seedDatabase(db, {
    adminEmail: env.adminEmail,
    adminPassword: env.adminPassword,
  });

  const app = createApp(db, {
    jwtSecret: env.jwtSecret,
    jwtExpiresIn: env.jwtExpiresIn,
    corsOrigin: env.corsOrigin,
  });

  app.listen(env.port, () => {
    console.log(`Ticket Booking API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
