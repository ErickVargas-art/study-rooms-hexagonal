import type { Reservation } from '../../domain/index.js';

/** Output port: where reservations are stored. */
export interface ReservationRepository {
  nextReservationId(): string;
  saveReservation(reservation: Reservation): void;
  findReservationById(id: string): Reservation | null;
  /** Active reservations of a room on a date, ordered by start time. */
  findActiveReservations(roomId: string, date: string): Reservation[];
}
