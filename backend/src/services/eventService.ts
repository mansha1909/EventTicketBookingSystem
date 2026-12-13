import { ConflictError, NotFoundError, ValidationError } from '../domain/errors';
import { EventRecord } from '../domain/types';
import {
  CreateEventInput,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput,
} from '../repositories/interfaces';
import {
  requireIsoDate,
  requireNonEmptyString,
  requireNonNegativeInteger,
  requireNonNegativePrice,
} from '../utils/validation';

/**
 * Business logic for creating, querying, updating, and deleting events.
 */
export class EventService {
  constructor(private readonly eventRepo: IEventRepository) {}

  createEvent(input: CreateEventInput): EventRecord {
    const eventCode = requireNonEmptyString(input.eventCode, 'eventCode');
    const name = requireNonEmptyString(input.name, 'name');
    const venue = requireNonEmptyString(input.venue, 'venue');
    const category = requireNonEmptyString(input.category, 'category').toLowerCase();
    const dateTime = requireIsoDate(input.dateTime, 'dateTime');
    const ticketPrice = requireNonNegativePrice(input.ticketPrice, 'ticketPrice');
    const seatsAvailable = requireNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');

    this.ensureUniqueEventCode(eventCode);

    return this.eventRepo.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
    });
  }

  listUpcomingEvents(): EventRecord[] {
    return this.eventRepo.findUpcoming(new Date().toISOString());
  }

  searchEvents(filters: EventSearchFilters): EventRecord[] {
    const normalized: EventSearchFilters = {
      includePast: filters.includePast,
    };
    if (filters.name?.trim()) {
      normalized.name = filters.name.trim();
    }
    if (filters.venue?.trim()) {
      normalized.venue = filters.venue.trim();
    }
    if (filters.category?.trim()) {
      normalized.category = filters.category.trim().toLowerCase();
    }
    if (filters.startDate) {
      normalized.startDate = requireIsoDate(filters.startDate, 'startDate');
    }
    if (filters.endDate) {
      normalized.endDate = requireIsoDate(filters.endDate, 'endDate');
    }
    if (filters.minPrice !== undefined) {
      normalized.minPrice = requireNonNegativePrice(filters.minPrice, 'minPrice');
    }
    if (filters.maxPrice !== undefined) {
      normalized.maxPrice = requireNonNegativePrice(filters.maxPrice, 'maxPrice');
    }
    if (
      normalized.minPrice !== undefined &&
      normalized.maxPrice !== undefined &&
      normalized.minPrice > normalized.maxPrice
    ) {
      throw new ValidationError('minPrice cannot exceed maxPrice');
    }

    return this.eventRepo.search(normalized, new Date().toISOString());
  }

  updateEvent(id: number, input: UpdateEventInput): EventRecord {
    const existing = this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError(`Event ${id} not found`);
    }

    const patch: UpdateEventInput = {};
    if (input.eventCode !== undefined) {
      const eventCode = requireNonEmptyString(input.eventCode, 'eventCode');
      this.ensureUniqueEventCode(eventCode, id);
      patch.eventCode = eventCode;
    }
    if (input.name !== undefined) {
      patch.name = requireNonEmptyString(input.name, 'name');
    }
    if (input.venue !== undefined) {
      patch.venue = requireNonEmptyString(input.venue, 'venue');
    }
    if (input.category !== undefined) {
      patch.category = requireNonEmptyString(input.category, 'category').toLowerCase();
    }
    if (input.dateTime !== undefined) {
      patch.dateTime = requireIsoDate(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      patch.ticketPrice = requireNonNegativePrice(input.ticketPrice, 'ticketPrice');
    }
    if (input.seatsAvailable !== undefined) {
      patch.seatsAvailable = requireNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');
    }

    const updated = this.eventRepo.update(id, patch);
    if (!updated) {
      throw new NotFoundError(`Event ${id} not found`);
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Event ${id} not found`);
    }
  }

  private ensureUniqueEventCode(eventCode: string, excludeEventId?: number): void {
    const duplicate = this.eventRepo.findByEventCode(eventCode);
    if (duplicate && duplicate.id !== excludeEventId) {
      throw new ConflictError(`Event code '${eventCode}' is already in use`);
    }
  }
}
