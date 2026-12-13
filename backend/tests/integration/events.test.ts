import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, DatabaseHandle } from '../../src/db/database';
import { createApp } from '../../src/app';
import { UserRepository } from '../../src/repositories/userRepository';
import { AuthService } from '../../src/services/authService';

const futureIso = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

describe('Events API Endpoints (Integration)', () => {
  let dbPath: string;
  let db: DatabaseHandle;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    dbPath = path.join(os.tmpdir(), `events-int-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
    db = createDatabase(dbPath);
    app = createApp(db, { jwtSecret: 'integration-secret', jwtExpiresIn: '1h' });

    const userRepo = new UserRepository(db);
    const authService = new AuthService(userRepo, {
      jwtSecret: 'integration-secret',
      jwtExpiresIn: '1h',
    });

    const admin = await authService.register({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'AdminPassword1',
      role: 'admin',
    });
    adminToken = admin.token;

    const regular = await authService.register({
      name: 'Regular User',
      email: 'user@test.com',
      password: 'UserPassword1',
      role: 'user',
    });
    userToken = regular.token;
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('rejects unauthenticated requests to protected event endpoints with 401', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('allows admin to create an event and forbids regular users with 403', async () => {
    const forbiddenRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'USR-1',
        name: 'Forbidden Event',
        venue: 'Hall',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 100,
      });
    expect(forbiddenRes.status).toBe(403);

    const createdRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'ADM-1',
        name: 'Symphony Gala',
        venue: 'Grand Opera House',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 120,
        seatsAvailable: 250,
      });

    expect(createdRes.status).toBe(201);
    expect(createdRes.body.eventCode).toBe('ADM-1');
    expect(createdRes.body.name).toBe('Symphony Gala');
  });

  it('rejects duplicate eventCode on POST and PUT with 409', async () => {
    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UNIQ-1',
        name: 'First',
        venue: 'V1',
        category: 'sports',
        dateTime: futureIso(4),
        ticketPrice: 20,
        seatsAvailable: 50,
      });

    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UNIQ-2',
        name: 'Second',
        venue: 'V2',
        category: 'sports',
        dateTime: futureIso(6),
        ticketPrice: 30,
        seatsAvailable: 60,
      });

    const dupCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UNIQ-1',
        name: 'Duplicate',
        venue: 'V3',
        category: 'sports',
        dateTime: futureIso(8),
        ticketPrice: 30,
        seatsAvailable: 60,
      });
    expect(dupCreate.status).toBe(409);

    const dupUpdate = await request(app)
      .put(`/api/events/${second.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'UNIQ-1' });
    expect(dupUpdate.status).toBe(409);

    const selfUpdate = await request(app)
      .put(`/api/events/${first.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'UNIQ-1', name: 'First Updated' });
    expect(selfUpdate.status).toBe(200);
    expect(selfUpdate.body.name).toBe('First Updated');
  });

  it('GET /api/events lists upcoming events and GET /api/events/search filters properly', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EV-CONCERT',
        name: 'Indie Rock Night',
        venue: 'Echo Stage',
        category: 'concert',
        dateTime: futureIso(3),
        ticketPrice: 45,
        seatsAvailable: 150,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EV-CONF',
        name: 'AI Developers Conf',
        venue: 'Metro Center',
        category: 'conference',
        dateTime: futureIso(12),
        ticketPrice: 299,
        seatsAvailable: 500,
      });

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(2);

    const searchRes = await request(app)
      .get('/api/events/search?category=concert&maxPrice=60')
      .set('Authorization', `Bearer ${userToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body).toHaveLength(1);
    expect(searchRes.body[0].eventCode).toBe('EV-CONCERT');
  });

  it('PUT and DELETE /api/events/:id enforce admin role and handle missing events', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EV-DEL',
        name: 'Theatre Play',
        venue: 'Royal Theatre',
        category: 'theatre',
        dateTime: futureIso(7),
        ticketPrice: 80,
        seatsAvailable: 120,
      });

    const userPut = await request(app)
      .put(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(userPut.status).toBe(403);

    const userDel = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDel.status).toBe(403);

    const adminDel = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDel.status).toBe(200);

    const missingDel = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missingDel.status).toBe(404);
  });
});
