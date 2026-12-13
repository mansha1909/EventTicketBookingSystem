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
 * Parses and validates a positive integer route parameter or numeric input.
 */
export function requirePositiveInteger(value: unknown, fieldName: string): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isInteger(num) || num < 1) {
    throw new ValidationError(`${fieldName} must be a whole number of at least 1`);
  }
  return num;
}
