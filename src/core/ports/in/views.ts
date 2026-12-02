/* Plain objects returned by the input ports. Adapters never receive entities. */

export interface RoomView {
  id: string;
  name: string;
  capacity: number;
}

export interface ReservationView {
  id: string;
  roomName: string;
  requesterName: string;
  requesterEmail: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  status: 'ACTIVE' | 'CANCELLED';
}

export interface AgendaView {
  room: RoomView;
  date: string;
  openingTime: string;
  closingTime: string;
  maxDurationHours: number;
  reservations: ReservationView[];
}
