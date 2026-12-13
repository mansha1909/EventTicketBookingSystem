import express, { Express } from 'express';
import cors from 'cors';
import { DatabaseHandle } from './db/database';
import { UserRepository } from './repositories/userRepository';
import { EventRepository } from './repositories/eventRepository';
import { AuthConfig, AuthService } from './services/authService';
import { EventService } from './services/eventService';
import { createRequireAuth } from './middleware/authMiddleware';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { errorHandler } from './middleware/errorHandler';

export interface AppOptions extends AuthConfig {
  corsOrigin?: string;
}

/**
 * Creates a configured Express application wired to the supplied SQLite database.
 */
export function createApp(db: DatabaseHandle, options: AppOptions): Express {
  const app = express();

  app.use(
    cors({
      origin: options.corsOrigin ?? '*',
    })
  );
  app.use(express.json());

  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const authService = new AuthService(userRepo, {
    jwtSecret: options.jwtSecret,
    jwtExpiresIn: options.jwtExpiresIn,
  });
  const eventService = new EventService(eventRepo);
  const requireAuth = createRequireAuth(authService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/events', createEventRouter(eventService, requireAuth));

  app.use(errorHandler);
  return app;
}
