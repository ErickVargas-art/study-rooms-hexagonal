import type { AgendaView, RoomView } from './views.js';

export interface AgendaQuery {
  roomName: string;
  date: string;
}

/** Input port - use case 4: active reservations of a room on a day, ordered by time. */
export interface GetAgendaUseCase {
  getAgenda(query: AgendaQuery): AgendaView;
  listRooms(): RoomView[];
}
