import { formatTime, type Reservation, type Room } from '../domain/index.js';
import type { ReservationView, RoomView } from '../ports/in/index.js';

export function toRoomView(room: Room): RoomView {
  return { id: room.id, name: room.name, capacity: room.capacity };
}

export function toReservationView(reservation: Reservation, room: Room): ReservationView {
  return {
    id: reservation.id,
    roomName: room.name,
    requesterName: reservation.requester.name,
    requesterEmail: reservation.requester.email,
    date: reservation.date,
    startTime: formatTime(reservation.startMinutes),
    endTime: formatTime(reservation.endMinutes),
    durationMinutes: reservation.durationMinutes,
    status: reservation.status,
  };
}
