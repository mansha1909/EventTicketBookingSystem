import { ConflictError, NotFoundError, ValidationError } from '../domain/errors';
import { EventRecord } from '../domain/types';
import {
  CreateEventInput,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput,
} from '../repositories/interfaces';
import { requireNonEmptyString } from '../utils/validation';

function parseIsoDate(value: unknown, fieldName: string): string {
  const raw = requireNonEmptyString(value, fieldName);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldName} must be a valid ISO date/time`);
  }
  return parsed.toISOString();
}

function parseNonNegativePrice(value: unknown): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isFinite(num) || num < 0) {
    throw new ValidationError('ticketPrice must be a non-negative number');
  }
  return Math.round(num * 100) / 100;
}

function parseNonNegativeInteger(value: unknown, fieldName: string): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isInteger(num) || num < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative whole number`);
  }
  return num;
}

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
    const dateTime = parseIsoDate(input.dateTime, 'dateTime');
    const ticketPrice = parseNonNegativePrice(input.ticketPrice);
    const seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');

    const duplicate = this.eventRepo.findByEventCode(eventCode);
    if (duplicate) {
      throw new ConflictError(`Event code '${eventCode}' is already in use`);
    }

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
      normalized.startDate = parseIsoDate(filters.startDate, 'startDate');
    }
    if (filters.endDate) {
      normalized.endDate = parseIsoDate(filters.endDate, 'endDate');
    }
    if (filters.minPrice !== undefined) {
      normalized.minPrice = parseNonNegativePrice(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      normalized.maxPrice = parseNonNegativePrice(filters.maxPrice);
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
      const duplicate = this.eventRepo.findByEventCode(eventCode);
      if (duplicate && duplicate.id !== id) {
        throw new ConflictError(`Event code '${eventCode}' is already in use`);
      }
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
      patch.dateTime = parseIsoDate(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      patch.ticketPrice = parseNonNegativePrice(input.ticketPrice);
    }
    if (input.seatsAvailable !== undefined) {
      patch.seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');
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
}
