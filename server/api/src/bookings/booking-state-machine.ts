import { BookingStatus } from '../generated/prisma';

/**
 * Defines valid booking status transitions.
 *
 * PENDING:
 *   CONFIRMED, CANCELLED, REJECTED
 *
 * CONFIRMED:
 *   CHECKED_IN, CANCELLED, NO_SHOW
 *
 * CHECKED_IN:
 *   COMPLETED
 *
 * Terminal states:
 *   COMPLETED, CANCELLED, REJECTED, NO_SHOW
 */
const ALLOWED_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  [BookingStatus.PENDING]: [
    BookingStatus.CONFIRMED,
    BookingStatus.CANCELLED,
    BookingStatus.REJECTED,
  ],

  [BookingStatus.CONFIRMED]: [
    BookingStatus.CHECKED_IN,
    BookingStatus.CANCELLED,
    BookingStatus.NO_SHOW,
  ],

  [BookingStatus.CHECKED_IN]: [BookingStatus.COMPLETED],

  [BookingStatus.COMPLETED]: [],

  [BookingStatus.CANCELLED]: [],

  [BookingStatus.REJECTED]: [],

  [BookingStatus.NO_SHOW]: [],
};

/**
 * Returns whether a booking can move from its current
 * status to the requested next status.
 */
export function isBookingTransitionAllowed(
  currentStatus: BookingStatus,
  nextStatus: BookingStatus,
): boolean {
  return ALLOWED_TRANSITIONS[currentStatus]?.includes(nextStatus) ?? false;
}

/**
 * Returns all valid next statuses for a booking.
 */
export function getAllowedBookingTransitions(
  currentStatus: BookingStatus,
): readonly BookingStatus[] {
  return ALLOWED_TRANSITIONS[currentStatus] ?? [];
}
