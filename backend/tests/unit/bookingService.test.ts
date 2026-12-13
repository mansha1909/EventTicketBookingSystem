import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, DatabaseHandle } from '../../src/db/database';
import { UserRepository } from '../../src/repositories/userRepository';
import { EventRepository } from '../../src/repositories/eventRepository';
import { BookingRepository } from '../../src/repositories/bookingRepository';
import { BookingService } from '../../src/services/bookingService';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../src/domain/errors';

const futureIso = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('BookingService (Unit)', () => {
  let dbPath: string;
  let db: DatabaseHandle;
  let eventRepo: EventRepository;
  let bookingService: BookingService;
  let userId1: number;
  let userId2: number;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `booking-unit-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
    db = createDatabase(dbPath);
    const userRepo = new UserRepository(db);
    eventRepo = new EventRepository(db);
    const bookingRepo = new BookingRepository(db);
    bookingService = new BookingService(db, eventRepo, bookingRepo);

    userId1 = userRepo.create({
      name: 'User One',
      email: 'u1@test.com',
      passwordHash: 'hash',
      role: 'user',
    }).id;

    userId2 = userRepo.create({
      name: 'User Two',
      email: 'u2@test.com',
      passwordHash: 'hash',
      role: 'user',
    }).id;
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('books tickets, calculates totalPrice at booking time, and decrements seatsAvailable', () => {
    const event = eventRepo.create({
      eventCode: 'BK-1',
      name: 'Symphony',
      venue: 'Hall',
      category: 'concert',
      dateTime: futureIso(5),
      ticketPrice: 49.99,
      seatsAvailable: 10,
    });

    const booking = bookingService.bookTickets(userId1, event.id, 3);
    expect(booking.userId).toBe(userId1);
    expect(booking.eventId).toBe(event.id);
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(149.97);
    expect(booking.status).toBe('confirmed');
    expect(booking.bookedAt).toBeTypeOf('string');

    const updatedEvent = eventRepo.findById(event.id)!;
    expect(updatedEvent.seatsAvailable).toBe(7);

    // Changing ticket price afterwards must not alter stored booking totalPrice
    eventRepo.update(event.id, { ticketPrice: 99.99 });
    const myBookings = bookingService.getUserBookings(userId1);
    expect(myBookings[0].totalPrice).toBe(149.97);
  });

  it('rejects invalid ticket counts (0, negative, decimal, > available) without altering seatsAvailable', () => {
    const event = eventRepo.create({
      eventCode: 'BK-2',
      name: 'Tech Talk',
      venue: 'Room 1',
      category: 'conference',
      dateTime: futureIso(5),
      ticketPrice: 25,
      seatsAvailable: 4,
    });

    for (const invalid of [0, -2, 1.5, 5, Number.NaN]) {
      expect(() => bookingService.bookTickets(userId1, event.id, invalid)).toThrow(ValidationError);
    }

    expect(eventRepo.findById(event.id)!.seatsAvailable).toBe(4);
  });

  it('rejects booking an event whose dateTime has already passed', () => {
    const pastEvent = eventRepo.create({
      eventCode: 'PAST-BK',
      name: 'Yesterday Show',
      venue: 'Stage',
      category: 'theatre',
      dateTime: pastIso(1),
      ticketPrice: 30,
      seatsAvailable: 20,
    });

    expect(() => bookingService.bookTickets(userId1, pastEvent.id, 2)).toThrow(ValidationError);
    expect(eventRepo.findById(pastEvent.id)!.seatsAvailable).toBe(20);
  });

  it('adds seats to an event and validates seat count', () => {
    const event = eventRepo.create({
      eventCode: 'SEAT-1',
      name: 'Arena Match',
      venue: 'Arena',
      category: 'sports',
      dateTime: futureIso(4),
      ticketPrice: 50,
      seatsAvailable: 10,
    });

    const updated = bookingService.addSeats(event.id, 50);
    expect(updated.seatsAvailable).toBe(60);

    expect(() => bookingService.addSeats(event.id, 0)).toThrow(ValidationError);
    expect(() => bookingService.addSeats(99999, 10)).toThrow(NotFoundError);
  });

  it('cancels a booking only for the owner before event start, restores seats, and rejects double cancel', () => {
    const event = eventRepo.create({
      eventCode: 'CAN-1',
      name: 'Comedy Night',
      venue: 'Club',
      category: 'theatre',
      dateTime: futureIso(3),
      ticketPrice: 35,
      seatsAvailable: 10,
    });

    const booking = bookingService.bookTickets(userId1, event.id, 4);
    expect(eventRepo.findById(event.id)!.seatsAvailable).toBe(6);

    // Different user cannot cancel
    expect(() => bookingService.cancelBooking(userId2, booking.id)).toThrow(ForbiddenError);

    // Owner cancels successfully
    const cancelled = bookingService.cancelBooking(userId1, booking.id);
    expect(cancelled.status).toBe('cancelled');
    expect(eventRepo.findById(event.id)!.seatsAvailable).toBe(10);

    // Cannot cancel twice
    expect(() => bookingService.cancelBooking(userId1, booking.id)).toThrow(ConflictError);
  });

  it('rejects cancelling a booking after the event has already started', () => {
    const event = eventRepo.create({
      eventCode: 'CAN-PAST',
      name: 'Live Now',
      venue: 'Club',
      category: 'concert',
      dateTime: futureIso(1),
      ticketPrice: 40,
      seatsAvailable: 10,
    });

    const booking = bookingService.bookTickets(userId1, event.id, 2);

    // Simulate event start passing
    eventRepo.update(event.id, { dateTime: pastIso(1) });

    expect(() => bookingService.cancelBooking(userId1, booking.id)).toThrow(ValidationError);
    expect(eventRepo.findById(event.id)!.seatsAvailable).toBe(8);
  });
});
