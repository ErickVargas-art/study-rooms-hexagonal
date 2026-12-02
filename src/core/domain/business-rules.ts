/**
 * Values personalised from the author's identity card (only digits).
 * D1 = last digit, D2 = second to last digit.
 * They are business rules, so they are defined once, here, in the core.
 */
const IDENTITY_CARD = '12687286';

const D1 = Number(IDENTITY_CARD.at(-1)); // 6
const D2 = Number(IDENTITY_CARD.at(-2)); // 8

/** Opening time of the service: 08:00. */
export const OPENING_HOUR = 8;

/** Closing time of the service: 18 + (D2 mod 4) = 18 + 0 = 18:00. */
export const CLOSING_HOUR = 18 + (D2 % 4);

/** Maximum duration of a reservation in hours: (D1 mod 3) + 2 = 0 + 2 = 2 hours. */
export const MAX_DURATION_HOURS = (D1 % 3) + 2;

/** Reservations are made in blocks of 30 minutes. */
export const SLOT_MINUTES = 30;
