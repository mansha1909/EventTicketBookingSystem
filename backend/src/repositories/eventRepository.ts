import { DatabaseHandle } from '../db/database';
import { EventRecord } from '../domain/types';
import {
  CreateEventInput,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput,
} from './interfaces';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

function mapEventRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * SQLite-backed repository for event persistence and search.
 */
export class EventRepository implements IEventRepository {
  constructor(private readonly db: DatabaseHandle) {}

  findById(id: number): EventRecord | null {
    const stmt = this.db.prepare('SELECT * FROM events WHERE id = ?');
    const row = stmt.get(id) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const stmt = this.db.prepare('SELECT * FROM events WHERE LOWER(event_code) = LOWER(?)');
    const row = stmt.get(eventCode) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  findUpcoming(nowIso: string): EventRecord[] {
    const stmt = this.db.prepare(
      'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC'
    );
    const rows = stmt.all(nowIso) as unknown as EventRow[];
    return rows.map(mapEventRow);
  }

  search(filters: EventSearchFilters, nowIso: string): EventRecord[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast) {
      clauses.push('date_time > ?');
      params.push(nowIso);
    }
    if (filters.name) {
      clauses.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name}%`);
    }
    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue}%`);
    }
    if (filters.category) {
      clauses.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }
    if (filters.startDate) {
      clauses.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      clauses.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const stmt = this.db.prepare(`SELECT * FROM events ${whereSql} ORDER BY date_time ASC`);
    const rows = stmt.all(...params) as unknown as EventRow[];
    return rows.map(mapEventRow);
  }

  create(input: CreateEventInput): EventRecord {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO events (
        event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      input.eventCode,
      input.name,
      input.venue,
      input.category,
      input.dateTime,
      input.ticketPrice,
      input.seatsAvailable,
      now,
      now
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created event');
    }
    return created;
  }

  update(id: number, input: UpdateEventInput): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const updatedAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE events
      SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
          ticket_price = ?, seats_available = ?, updated_at = ?
      WHERE id = ?
    `);
    stmt.run(
      input.eventCode ?? existing.eventCode,
      input.name ?? existing.name,
      input.venue ?? existing.venue,
      input.category ?? existing.category,
      input.dateTime ?? existing.dateTime,
      input.ticketPrice ?? existing.ticketPrice,
      input.seatsAvailable ?? existing.seatsAvailable,
      updatedAt,
      id
    );
    return this.findById(id);
  }

  adjustSeats(id: number, delta: number): EventRecord | null {
    const updatedAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE events
      SET seats_available = seats_available + ?, updated_at = ?
      WHERE id = ? AND seats_available + ? >= 0
    `);
    const result = stmt.run(delta, updatedAt, id, delta);
    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(id);
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM events WHERE id = ?');
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }
}
