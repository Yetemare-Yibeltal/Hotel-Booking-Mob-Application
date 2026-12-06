import { randomUUID } from 'node:crypto';

/**
 * Generates a customer-friendly booking reference.
 *
 * Example: GH-A1B2C3D4E5F6
 *
 * The reference is not a security token. Database uniqueness
 * is enforced by the Booking model's unique constraint.
 */
export function generateBookingReference(): string {
  const uniquePart = randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase();

  return `GH-${uniquePart}`;
}
