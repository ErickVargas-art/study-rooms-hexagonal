import { describe, expect, it } from 'vitest';
import {
  CLOSING_HOUR,
  InvalidDurationError,
  InvalidRequesterError,
  MAX_DURATION_HOURS,
  OutsideBusinessHoursError,
  OverlappingReservationError,
  PastReservationError,
  Reservation,
  ReservationNotActiveError,
  type NewReservation,
} from '../../../src/core/domain/index.js';

/** 3 December 2026, 08:00 local time. */
const NOW = new Date(2026, 11, 3, 8, 0);

const base: NewReservation = {
  id: '1',
  roomId: 'R1',
  requesterName: 'Ana Quispe',
  requesterEmail: 'ana@uatf.edu.bo',
  date: '2026-12-04',
  startTime: '10:00',
  durationMinutes: 60,
};
const reserve = (changes: Partial<NewReservation> = {}) =>
  Reservation.create({ ...base, ...changes }, NOW);

describe('Personalised values (CI 12687286)', () => {
  it('closes at 18:00 (18 + D2 mod 4, D2 = 8) and allows 2 hours (D1 mod 3 + 2, D1 = 6)', () => {
    expect(CLOSING_HOUR).toBe(18);
    expect(MAX_DURATION_HOURS).toBe(2);
  });
});

describe('Rule 1: business hours', () => {
  it('accepts a reservation that starts at 08:00', () => {
    expect(reserve({ startTime: '08:00' }).startMinutes).toBe(480);
  });

  it('accepts a reservation that ends exactly at the closing time', () => {
    expect(reserve({ startTime: '16:00', durationMinutes: 120 }).endMinutes).toBe(18 * 60);
  });

  it('rejects a reservation that starts before 08:00', () => {
    expect(() => reserve({ startTime: '07:30' })).toThrow(OutsideBusinessHoursError);
  });

  it('rejects a reservation that ends after 18:00', () => {
    expect(() => reserve({ startTime: '17:30', durationMinutes: 60 })).toThrow(
      /fuera del horario de atención \(08:00 a 18:00\)/,
    );
  });
});

describe('Rule 2: duration', () => {
  it.each([0, -30, 45])('rejects %s minutes (not positive or not a multiple of 30)', (minutes) => {
    expect(() => reserve({ durationMinutes: minutes })).toThrow(InvalidDurationError);
  });

  it('accepts the maximum duration of 2 hours and rejects 2 h 30 min', () => {
    expect(reserve({ durationMinutes: 120 }).durationMinutes).toBe(120);
    expect(() => reserve({ durationMinutes: 150 })).toThrow(/duración máxima de 2 horas/);
  });
});

describe('Rule 3: overlapping', () => {
  const existing = reserve({ id: '1', startTime: '10:00', durationMinutes: 60 });

  it('rejects a reservation that overlaps an active one of the same room and date', () => {
    const other = reserve({ id: '2', startTime: '10:30', durationMinutes: 60 });
    expect(() => other.ensureDoesNotOverlap([existing])).toThrow(OverlappingReservationError);
  });

  it('allows a reservation that starts exactly when the other ends', () => {
    const next = reserve({ id: '2', startTime: '11:00' });
    expect(() => next.ensureDoesNotOverlap([existing])).not.toThrow();
  });

  it('ignores other rooms, other dates and cancelled reservations', () => {
    const cancelled = reserve({ id: '3', startTime: '10:00' });
    cancelled.cancel();
    const candidate = reserve({ id: '4', startTime: '10:00' });
    expect(candidate.overlaps(reserve({ id: '5', roomId: 'R2' }))).toBe(false);
    expect(candidate.overlaps(reserve({ id: '6', date: '2026-12-05' }))).toBe(false);
    expect(candidate.overlaps(cancelled)).toBe(false);
  });
});

describe('Rule 4: no reservations in the past', () => {
  it('rejects a date before today', () => {
    expect(() => reserve({ date: '2026-12-02' })).toThrow(PastReservationError);
  });

  it('rejects an earlier time of today and accepts the current time', () => {
    const later = new Date(2026, 11, 3, 10, 15);
    expect(() =>
      Reservation.create({ ...base, date: '2026-12-03', startTime: '10:00' }, later),
    ).toThrow(PastReservationError);
    expect(
      Reservation.create({ ...base, date: '2026-12-03', startTime: '10:30' }, later).isActive,
    ).toBe(true);
  });
});

describe('Reservation lifecycle and requester', () => {
  it('can only cancel an active reservation', () => {
    const reservation = reserve();
    reservation.cancel();
    expect(reservation.status).toBe('CANCELLED');
    expect(() => reservation.cancel()).toThrow(ReservationNotActiveError);
  });

  it('requires a valid email', () => {
    expect(() => reserve({ requesterEmail: 'ana-sin-arroba' })).toThrow(InvalidRequesterError);
  });
});
