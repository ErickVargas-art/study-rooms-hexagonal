import type { ReservationView } from './views.js';

export interface CancelReservationCommand {
  reservationId: string;
}

/** Input port - use case 3: cancels an existing active reservation and notifies the requester. */
export interface CancelReservationUseCase {
  cancelReservation(command: CancelReservationCommand): ReservationView;
}
