import { CLOSING_HOUR, MAX_DURATION_HOURS, OPENING_HOUR, SLOT_MINUTES } from './business-rules.js';
import {
  InvalidDurationError,
  OutsideBusinessHoursError,
  OverlappingReservationError,
  PastReservationError,
  ReservationNotActiveError,
} from './errors.js';
import { Requester } from './requester.js';
import { formatTime, parseDate, parseTime, splitMoment } from './time.js';

export type ReservationStatus = 'ACTIVE' | 'CANCELLED';

export interface NewReservation {
  id: string;
  roomId: string;
  requesterName: string;
  requesterEmail: string;
  date: string;
  startTime: string;
  durationMinutes: number;
}

export interface ReservationSnapshot {
  id: string;
  roomId: string;
  requesterName: string;
  requesterEmail: string;
  date: string;
  startMinutes: number;
  durationMinutes: number;
  status: ReservationStatus;
}

/** Entity: reservation of a room on a date, from a start time and for a duration. */
export class Reservation {
  private constructor(
    readonly id: string,
    readonly roomId: string,
    readonly requester: Requester,
    readonly date: string,
    readonly startMinutes: number,
    readonly durationMinutes: number,
    private currentStatus: ReservationStatus,
  ) {}

  /**
   * Creates a reservation validating the rules that only depend on the reservation itself.
   * @param now current moment given by the Clock port.
   */
  static create(props: NewReservation, now: Date): Reservation {
    const requester = Requester.create(props.requesterName, props.requesterEmail);
    const date = parseDate(props.date);
    const start = parseTime(props.startTime);
    Reservation.validateDuration(props.durationMinutes);
    Reservation.validateBusinessHours(start, props.durationMinutes);
    Reservation.validateNotInThePast(date, start, now);
    return new Reservation(
      props.id,
      props.roomId,
      requester,
      date,
      start,
      props.durationMinutes,
      'ACTIVE',
    );
  }

  /** Rebuilds a reservation that was already validated and stored. */
  static restore(s: ReservationSnapshot): Reservation {
    return new Reservation(
      s.id,
      s.roomId,
      Requester.create(s.requesterName, s.requesterEmail),
      s.date,
      s.startMinutes,
      s.durationMinutes,
      s.status,
    );
  }

  /** Rule: greater than zero, multiple of 30 minutes and not above the maximum (2 h). */
  private static validateDuration(minutes: number): void {
    const max = MAX_DURATION_HOURS * 60;
    if (!Number.isInteger(minutes) || minutes <= 0 || minutes % SLOT_MINUTES !== 0) {
      throw new InvalidDurationError(
        `La duración debe ser mayor que cero y múltiplo de ${SLOT_MINUTES} minutos (recibido: ${minutes}).`,
      );
    }
    if (minutes > max) {
      throw new InvalidDurationError(
        `La duración de ${minutes} minutos supera la duración máxima de ${MAX_DURATION_HOURS} horas (${max} minutos).`,
      );
    }
  }

  /** Rule: starts at 08:00 or later and ends at the closing time (18:00) at the latest. */
  private static validateBusinessHours(start: number, duration: number): void {
    const opening = OPENING_HOUR * 60;
    const closing = CLOSING_HOUR * 60;
    if (start < opening || start + duration > closing) {
      throw new OutsideBusinessHoursError(
        `La reserva ${formatTime(start)}-${formatTime(start + duration)} está fuera del horario de atención ` +
          `(${formatTime(opening)} a ${formatTime(closing)}).`,
      );
    }
  }

  /** Rule: it is not possible to book in the past, according to the clock of the system. */
  private static validateNotInThePast(date: string, start: number, now: Date): void {
    const current = splitMoment(now);
    if (date < current.date || (date === current.date && start < current.minutes)) {
      throw new PastReservationError(
        `No se puede reservar en el pasado: ${date} ${formatTime(start)} es anterior a ` +
          `${current.date} ${formatTime(current.minutes)}.`,
      );
    }
  }

  get endMinutes(): number {
    return this.startMinutes + this.durationMinutes;
  }

  get status(): ReservationStatus {
    return this.currentStatus;
  }

  get isActive(): boolean {
    return this.currentStatus === 'ACTIVE';
  }

  /**
   * Rule: two active reservations of the same room on the same date cannot overlap.
   * A reservation that ends exactly when the other starts is not an overlap.
   */
  overlaps(other: Reservation): boolean {
    return (
      this.isActive &&
      other.isActive &&
      this.roomId === other.roomId &&
      this.date === other.date &&
      this.startMinutes < other.endMinutes &&
      other.startMinutes < this.endMinutes
    );
  }

  ensureDoesNotOverlap(others: readonly Reservation[]): void {
    const conflict = others.find((other) => other.id !== this.id && this.overlaps(other));
    if (conflict) {
      throw new OverlappingReservationError(
        `La sala ya está reservada de ${formatTime(conflict.startMinutes)} a ${formatTime(conflict.endMinutes)} ` +
          `el ${conflict.date} (reserva #${conflict.id}).`,
      );
    }
  }

  /** Only an active reservation can be cancelled. */
  cancel(): void {
    if (!this.isActive) {
      throw new ReservationNotActiveError(`La reserva #${this.id} ya estaba cancelada.`);
    }
    this.currentStatus = 'CANCELLED';
  }

  toSnapshot(): ReservationSnapshot {
    return {
      id: this.id,
      roomId: this.roomId,
      requesterName: this.requester.name,
      requesterEmail: this.requester.email,
      date: this.date,
      startMinutes: this.startMinutes,
      durationMinutes: this.durationMinutes,
      status: this.currentStatus,
    };
  }
}
