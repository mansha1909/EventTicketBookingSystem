import { ValidationError } from '../domain/errors';

/**
 * Ensures a value is a non-empty trimmed string, throwing ValidationError otherwise.
 */
export function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${fieldName} is required`);
  }
  return value.trim();
}

/**
 * Parses and validates a positive integer (>= 1) from a route parameter or payload.
 */
export function requirePositiveInteger(value: unknown, fieldName: string): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isInteger(num) || num < 1) {
    throw new ValidationError(`${fieldName} must be a whole number of at least 1`);
  }
  return num;
}

/**
 * Parses and validates a non-negative whole number (>= 0).
 */
export function requireNonNegativeInteger(value: unknown, fieldName: string): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isInteger(num) || num < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative whole number`);
  }
  return num;
}

/**
 * Parses and validates a non-negative monetary price rounded to 2 decimals.
 */
export function requireNonNegativePrice(value: unknown, fieldName = 'ticketPrice'): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isFinite(num) || num < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative number`);
  }
  return Math.round(num * 100) / 100;
}

/**
 * Parses an ISO-8601 date/time string and normalizes it to UTC ISO format.
 */
export function requireIsoDate(value: unknown, fieldName: string): string {
  const raw = requireNonEmptyString(value, fieldName);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldName} must be a valid ISO date/time`);
  }
  return parsed.toISOString();
}
