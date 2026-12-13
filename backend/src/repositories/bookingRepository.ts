import { DatabaseHandle } from '../db/database';
import { BookingRecord, BookingStatus, BookingWithEvent } from '../domain/types';
import { CreateBookingInput, IBookingRepository } from './interfaces';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingJoinRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
}

function mapBookingRow(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
  };
}

/**
 * SQLite-backed repository for booking persistence and retrieval.
 */
export class BookingRepository implements IBookingRepository {
  constructor(private readonly db: DatabaseHandle) {}

  findById(id: number): BookingRecord | null {
    const stmt = this.db.prepare('SELECT * FROM bookings WHERE id = ?');
    const row = stmt.get(id) as BookingRow | undefined;
    return row ? mapBookingRow(row) : null;
  }

  findByUserIdWithEvent(userId: number): BookingWithEvent[] {
    const stmt = this.db.prepare(`
      SELECT
        b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
        e.event_code, e.name AS event_name, e.venue AS event_venue,
        e.category AS event_category, e.date_time AS event_date_time, e.ticket_price AS event_ticket_price
      FROM bookings b
      INNER JOIN events e ON e.id = b.event_id
      WHERE b.user_id = ?
      ORDER BY b.booked_at DESC, b.id DESC
    `);
    const rows = stmt.all(userId) as unknown as BookingJoinRow[];
    return rows.map((row) => ({
      ...mapBookingRow(row),
      event: {
        id: row.event_id,
        eventCode: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        dateTime: row.event_date_time,
        ticketPrice: row.event_ticket_price,
      },
    }));
  }

  create(input: CreateBookingInput): BookingRecord {
    const stmt = this.db.prepare(`
      INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
      VALUES (?, ?, ?, ?, ?, 'confirmed')
    `);
    const result = stmt.run(
      input.userId,
      input.eventId,
      input.tickets,
      input.totalPrice,
      input.bookedAt
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created booking');
    }
    return created;
  }

  markCancelled(id: number): BookingRecord | null {
    const stmt = this.db.prepare(
      "UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'"
    );
    const result = stmt.run(id);
    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(id);
  }
}
