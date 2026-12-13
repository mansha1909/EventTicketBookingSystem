import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, DatabaseHandle } from '../../src/db/database';
import { EventRepository } from '../../src/repositories/eventRepository';
import { EventService } from '../../src/services/eventService';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors';

const futureIso = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('EventService (Unit)', () => {
  let dbPath: string;
  let db: DatabaseHandle;
  let eventService: EventService;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `event-unit-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
    db = createDatabase(dbPath);
    const eventRepo = new EventRepository(db);
    eventService = new EventService(eventRepo);
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('creates an event with valid fields', () => {
    const created = eventService.createEvent({
      eventCode: 'EVT-101',
      name: 'Rock Night Live',
      venue: 'Madison Arena',
      category: 'concert',
      dateTime: futureIso(10),
      ticketPrice: 75.5,
      seatsAvailable: 200,
    });

    expect(created.id).toBeTypeOf('number');
    expect(created.eventCode).toBe('EVT-101');
    expect(created.name).toBe('Rock Night Live');
    expect(created.seatsAvailable).toBe(200);
  });

  it('rejects creating an event with a duplicate eventCode (case-insensitive)', () => {
    eventService.createEvent({
      eventCode: 'EVT-101',
      name: 'Event One',
      venue: 'Venue A',
      category: 'concert',
      dateTime: futureIso(5),
      ticketPrice: 50,
      seatsAvailable: 100,
    });

    expect(() =>
      eventService.createEvent({
        eventCode: 'evt-101',
        name: 'Event Two',
        venue: 'Venue B',
        category: 'sports',
        dateTime: futureIso(6),
        ticketPrice: 60,
        seatsAvailable: 50,
      })
    ).toThrow(ConflictError);
  });

  it('validates negative price, invalid seats, and invalid dateTime', () => {
    expect(() =>
      eventService.createEvent({
        eventCode: 'BAD-1',
        name: 'Bad Price',
        venue: 'Venue',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: -10,
        seatsAvailable: 10,
      })
    ).toThrow(ValidationError);

    expect(() =>
      eventService.createEvent({
        eventCode: 'BAD-2',
        name: 'Bad Seats',
        venue: 'Venue',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 10,
        seatsAvailable: 2.5,
      })
    ).toThrow(ValidationError);

    expect(() =>
      eventService.createEvent({
        eventCode: 'BAD-3',
        name: 'Bad Date',
        venue: 'Venue',
        category: 'concert',
        dateTime: 'not-a-date',
        ticketPrice: 10,
        seatsAvailable: 10,
      })
    ).toThrow(ValidationError);
  });

  it('lists only upcoming events sorted chronologically', () => {
    eventService.createEvent({
      eventCode: 'PAST-1',
      name: 'Past Concert',
      venue: 'Old Hall',
      category: 'concert',
      dateTime: pastIso(2),
      ticketPrice: 30,
      seatsAvailable: 50,
    });
    eventService.createEvent({
      eventCode: 'FUT-2',
      name: 'Later Conference',
      venue: 'Tech Hub',
      category: 'conference',
      dateTime: futureIso(15),
      ticketPrice: 150,
      seatsAvailable: 300,
    });
    eventService.createEvent({
      eventCode: 'FUT-1',
      name: 'Soon Sports',
      venue: 'City Stadium',
      category: 'sports',
      dateTime: futureIso(3),
      ticketPrice: 40,
      seatsAvailable: 500,
    });

    const upcoming = eventService.listUpcomingEvents();
    expect(upcoming).toHaveLength(2);
    expect(upcoming.map((e) => e.eventCode)).toEqual(['FUT-1', 'FUT-2']);
  });

  it('updates an event while enforcing unique eventCode across other events', () => {
    const first = eventService.createEvent({
      eventCode: 'CODE-A',
      name: 'First',
      venue: 'Hall A',
      category: 'theatre',
      dateTime: futureIso(5),
      ticketPrice: 45,
      seatsAvailable: 80,
    });
    eventService.createEvent({
      eventCode: 'CODE-B',
      name: 'Second',
      venue: 'Hall B',
      category: 'concert',
      dateTime: futureIso(7),
      ticketPrice: 55,
      seatsAvailable: 90,
    });

    const updated = eventService.updateEvent(first.id, {
      eventCode: 'CODE-A',
      name: 'First Updated',
      ticketPrice: 65,
    });
    expect(updated.name).toBe('First Updated');
    expect(updated.ticketPrice).toBe(65);

    expect(() =>
      eventService.updateEvent(first.id, {
        eventCode: 'CODE-B',
      })
    ).toThrow(ConflictError);

    expect(() => eventService.updateEvent(99999, { name: 'Missing' })).toThrow(NotFoundError);
  });

  it('searches events by name, venue, category, date range, and price range', () => {
    eventService.createEvent({
      eventCode: 'S-1',
      name: 'Jazz Festival',
      venue: 'Blue Note Club',
      category: 'concert',
      dateTime: futureIso(5),
      ticketPrice: 40,
      seatsAvailable: 100,
    });
    eventService.createEvent({
      eventCode: 'S-2',
      name: 'TypeScript Summit',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: futureIso(20),
      ticketPrice: 200,
      seatsAvailable: 400,
    });
    eventService.createEvent({
      eventCode: 'S-3',
      name: 'Championship Finals',
      venue: 'National Stadium',
      category: 'sports',
      dateTime: futureIso(10),
      ticketPrice: 95,
      seatsAvailable: 1000,
    });

    expect(eventService.searchEvents({ name: 'jazz' })).toHaveLength(1);
    expect(eventService.searchEvents({ venue: 'stadium' })).toHaveLength(1);
    expect(eventService.searchEvents({ category: 'conference' })).toHaveLength(1);
    expect(eventService.searchEvents({ minPrice: 50, maxPrice: 120 })).toHaveLength(1);
    expect(
      eventService.searchEvents({
        startDate: futureIso(8),
        endDate: futureIso(15),
      })
    ).toHaveLength(1);
  });

  it('deletes an existing event and throws NotFoundError for missing event', () => {
    const evt = eventService.createEvent({
      eventCode: 'DEL-1',
      name: 'Delete Me',
      venue: 'Nowhere',
      category: 'theatre',
      dateTime: futureIso(4),
      ticketPrice: 25,
      seatsAvailable: 10,
    });

    eventService.deleteEvent(evt.id);
    expect(eventService.listUpcomingEvents()).toHaveLength(0);
    expect(() => eventService.deleteEvent(evt.id)).toThrow(NotFoundError);
  });
});
