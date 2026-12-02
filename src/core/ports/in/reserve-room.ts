import type { ReservationView } from './views.js';

export interface ReserveRoomCommand {
  roomName: string;
  requesterName: string;
  requesterEmail: string;
  date: string;
  startTime: string;
  durationMinutes: number;
}

/** Input port - use case 2: books a room and notifies the requester. */
export interface ReserveRoomUseCase {
  reserveRoom(command: ReserveRoomCommand): ReservationView;
}
