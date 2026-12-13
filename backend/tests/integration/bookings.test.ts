import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, DatabaseHandle } from '../../src/db/database';
import { createApp } from '../../src/app';
import { UserRepository } from '../../src/repositories/userRepository';
import { EventRepository } from '../../src/repositories/eventRepository';
import { AuthService } from '../../src/services/authService';

const futureIso = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Bookings API Endpoints (Integration)', () => {
  let dbPath: string;
  let db: DatabaseHandle;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;

  beforeEach(async () => {
    dbPath = path.join(os.tmpdir(), `bookings-int-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
    db = createDatabase(dbPath);
    app = createApp(db, { jwtSecret: 'integration-secret', jwtExpiresIn: '1h' });

    const userRepo = new UserRepository(db);
    const authService = new AuthService(userRepo, {
      jwtSecret: 'integration-secret',
      jwtExpiresIn: '1h',
    });

    adminToken = (
      await authService.register({
        name: 'Admin',
        email: 'admin@test.com',
        password: 'AdminPassword1',
        role: 'admin',
      })
    ).token;

    userToken = (
      await authService.register({
        name: 'Alice',
        email: 'alice@test.com',
        password: 'UserPassword1',
        role: 'user',
      })
    ).token;

    otherUserToken = (
      await authService.register({
        name: 'Bob',
        email: 'bob@test.com',
        password: 'UserPassword1',
        role: 'user',
      })
    ).token;
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('POST /api/events/:id/book books tickets, updates seats, and rejects invalid/oversold requests', async () => {
    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'CON-1',
        name: 'Summer Rock',
        venue: 'Park Arena',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 60,
        seatsAvailable: 5,
      });
    const eventId = eventRes.body.id;

    const okBook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(okBook.status).toBe(201);
    expect(okBook.body.tickets).toBe(2);
    expect(okBook.body.totalPrice).toBe(120);
    expect(okBook.body.status).toBe('confirmed');

    const overBook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });
    expect(overBook.status).toBe(400);

    const fractionalBook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1.5 });
    expect(fractionalBook.status).toBe(400);

    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsAfter.body[0].seatsAvailable).toBe(3);
  });

  it('POST /api/events/:id/book rejects past events with 400', async () => {
    const eventRepo = new EventRepository(db);
    const pastEvent = eventRepo.create({
      eventCode: 'OLD-1',
      name: 'Past Event',
      venue: 'Old Venue',
      category: 'theatre',
      dateTime: pastIso(2),
      ticketPrice: 40,
      seatsAvailable: 20,
    });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(400);
  });

  it('POST /api/events/:id/add-seats is admin-only and increments seatsAvailable', async () => {
    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SEAT-API',
        name: 'Tech Conf',
        venue: 'Hall C',
        category: 'conference',
        dateTime: futureIso(8),
        ticketPrice: 100,
        seatsAvailable: 10,
      });
    const eventId = eventRes.body.id;

    const userAttempt = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 20 });
    expect(userAttempt.status).toBe(403);

    const adminAdd = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(adminAdd.status).toBe(200);
    expect(adminAdd.body.seatsAvailable).toBe(60);
  });

  it('GET /api/bookings/me and POST /api/bookings/:id/cancel enforce ownership and restore seats', async () => {
    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'MY-BK',
        name: 'Jazz Evening',
        venue: 'Blue Hall',
        category: 'concert',
        dateTime: futureIso(6),
        ticketPrice: 50,
        seatsAvailable: 20,
      });
    const eventId = eventRes.body.id;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.id;

    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myBookingsRes.status).toBe(200);
    expect(myBookingsRes.body).toHaveLength(1);
    expect(myBookingsRes.body[0].event.name).toBe('Jazz Evening');

    // Bob cannot cancel Alice's booking
    const bobCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(bobCancel.status).toBe(403);

    // Alice cancels her booking
    const aliceCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(aliceCancel.status).toBe(200);
    expect(aliceCancel.body.status).toBe('cancelled');

    // Seats restored to 20
    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsAfter.body[0].seatsAvailable).toBe(20);

    // Double cancel rejected
    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(secondCancel.status).toBe(409);
  });
});
