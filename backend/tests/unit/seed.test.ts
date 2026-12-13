import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, DatabaseHandle } from '../../src/db/database';
import { seedDatabase } from '../../src/db/seed';
import { UserRepository } from '../../src/repositories/userRepository';
import { EventRepository } from '../../src/repositories/eventRepository';

describe('seedDatabase (Unit)', () => {
  let dbPath: string;
  let db: DatabaseHandle;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `seed-unit-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
    db = createDatabase(dbPath);
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('seeds admin user and sample upcoming events idempotently', async () => {
    await seedDatabase(db, {
      adminEmail: 'admin@ticketbooking.com',
      adminPassword: 'AdminPassword1',
    });

    // Running twice must remain idempotent without throwing duplicate errors
    await seedDatabase(db, {
      adminEmail: 'admin@ticketbooking.com',
      adminPassword: 'AdminPassword1',
    });

    const userRepo = new UserRepository(db);
    const eventRepo = new EventRepository(db);

    const admin = userRepo.findByEmail('admin@ticketbooking.com');
    expect(admin).not.toBeNull();
    expect(admin!.role).toBe('admin');

    const events = eventRepo.findUpcoming(new Date().toISOString());
    expect(events.length).toBeGreaterThanOrEqual(4);
  });
});
