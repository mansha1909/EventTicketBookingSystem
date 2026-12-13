import { DatabaseHandle, runInTransaction } from '../db/database';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../domain/errors';
import { BookingRecord, BookingWithEvent, EventRecord } from '../domain/types';
import { IBookingRepository, IEventRepository } from '../repositories/interfaces';
import { requirePositiveInteger } from '../utils/validation';

/**
 * Transactional business logic for ticket bookings, seat replenishment, and cancellations.
 */
export class BookingService {
  constructor(
    private readonly db: DatabaseHandle,
    private readonly eventRepo: IEventRepository,
    private readonly bookingRepo: IBookingRepository
  ) {}

  bookTickets(userId: number, eventId: number, rawTickets: unknown): BookingRecord {
    const tickets = requirePositiveInteger(rawTickets, 'tickets');

    return runInTransaction(this.db, () => {
      const event = this.eventRepo.findById(eventId);
      if (!event) {
        throw new NotFoundError(`Event ${eventId} not found`);
      }
      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot book tickets for an event that has already started or passed');
      }
      if (tickets > event.seatsAvailable) {
        throw new ValidationError(
          `Only ${event.seatsAvailable} seat(s) available for this event`
        );
      }

      const updatedEvent = this.eventRepo.adjustSeats(eventId, -tickets);
      if (!updatedEvent) {
        throw new ValidationError('Insufficient seats available');
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      return this.bookingRepo.create({
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt: new Date().toISOString(),
      });
    });
  }

  addSeats(eventId: number, rawSeats: unknown): EventRecord {
    const seats = requirePositiveInteger(rawSeats, 'seats');

    return runInTransaction(this.db, () => {
      const existing = this.eventRepo.findById(eventId);
      if (!existing) {
        throw new NotFoundError(`Event ${eventId} not found`);
      }

      const updated = this.eventRepo.adjustSeats(eventId, seats);
      if (!updated) {
        throw new NotFoundError(`Event ${eventId} not found`);
      }
      return updated;
    });
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepo.findByUserIdWithEvent(userId);
  }

  cancelBooking(userId: number, bookingId: number): BookingRecord {
    return runInTransaction(this.db, () => {
      const booking = this.bookingRepo.findById(bookingId);
      if (!booking) {
        throw new NotFoundError(`Booking ${bookingId} not found`);
      }
      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }
      if (booking.status === 'cancelled') {
        throw new ConflictError('Booking has already been cancelled');
      }

      const event = this.eventRepo.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError(`Event ${booking.eventId} not found`);
      }
      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      const cancelled = this.bookingRepo.markCancelled(bookingId);
      if (!cancelled) {
        throw new ConflictError('Booking has already been cancelled');
      }

      this.eventRepo.adjustSeats(booking.eventId, booking.tickets);
      return cancelled;
    });
  }
}
