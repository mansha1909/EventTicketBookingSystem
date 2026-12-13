import { DatabaseHandle } from './database';
import { UserRepository } from '../repositories/userRepository';
import { EventRepository } from '../repositories/eventRepository';
import { AuthService } from '../services/authService';
import { EventService } from '../services/eventService';

export interface SeedOptions {
  adminEmail: string;
  adminPassword: string;
}

/**
 * Seeds a default administrator account and initial upcoming sample events
 * if they do not already exist in the database.
 */
export async function seedDatabase(
  db: DatabaseHandle,
  options: SeedOptions
): Promise<void> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const authService = new AuthService(userRepo, {
    jwtSecret: 'seed-only',
    jwtExpiresIn: '1h',
  });
  const eventService = new EventService(eventRepo);

  const existingAdmin = userRepo.findByEmail(options.adminEmail);
  if (!existingAdmin) {
    await authService.register({
      name: 'Event Admin',
      email: options.adminEmail,
      password: options.adminPassword,
      role: 'admin',
    });
  }

  const upcoming = eventService.listUpcomingEvents();
  if (upcoming.length === 0) {
    const daysFromNow = (days: number, hour = 19) => {
      const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      d.setUTCHours(hour, 0, 0, 0);
      return d.toISOString();
    };

    const sampleEvents = [
      {
        eventCode: 'CON-2027-01',
        name: 'Midnight Symphony & Lights',
        venue: 'Grand Philharmonic Hall',
        category: 'concert',
        dateTime: daysFromNow(7, 19),
        ticketPrice: 85.0,
        seatsAvailable: 140,
      },
      {
        eventCode: 'TECH-2027-02',
        name: 'Cloud & AI Engineering Summit',
        venue: 'Metro Convention Center',
        category: 'conference',
        dateTime: daysFromNow(14, 9),
        ticketPrice: 249.0,
        seatsAvailable: 320,
      },
      {
        eventCode: 'SPT-2027-03',
        name: 'Premier City Derby Finals',
        venue: 'National Olympic Stadium',
        category: 'sports',
        dateTime: daysFromNow(21, 16),
        ticketPrice: 65.0,
        seatsAvailable: 500,
      },
      {
        eventCode: 'THT-2027-04',
        name: 'The Glass Horizon (Live Theatre)',
        venue: 'Royal Playhouse Theatre',
        category: 'theatre',
        dateTime: daysFromNow(10, 20),
        ticketPrice: 55.0,
        seatsAvailable: 4,
      },
      {
        eventCode: 'CON-2027-05',
        name: 'Electric Pulse Indie Festival',
        venue: 'Harbor Amphitheatre',
        category: 'concert',
        dateTime: daysFromNow(30, 18),
        ticketPrice: 110.0,
        seatsAvailable: 0,
      },
    ];

    for (const evt of sampleEvents) {
      if (!eventRepo.findByEventCode(evt.eventCode)) {
        eventService.createEvent(evt);
      }
    }
  }
}
