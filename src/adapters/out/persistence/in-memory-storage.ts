import type { ReservationRepository, RoomRepository } from '../../../core/index.js';
import { Reservation, type Room } from '../../../core/index.js';

/** Output adapter: keeps rooms and reservations in memory (used by the tests). */
export class InMemoryStorage implements RoomRepository, ReservationRepository {
  private readonly rooms = new Map<string, Room>();
  private readonly reservations = new Map<string, Reservation>();

  nextRoomId(): string {
    return String(this.rooms.size + 1);
  }

  saveRoom(room: Room): void {
    this.rooms.set(room.id, room);
  }

  findRoomById(id: string): Room | null {
    return this.rooms.get(id) ?? null;
  }

  findRoomByName(name: string): Room | null {
    return [...this.rooms.values()].find((room) => room.hasName(name)) ?? null;
  }

  findAllRooms(): Room[] {
    return [...this.rooms.values()];
  }

  nextReservationId(): string {
    return String(this.reservations.size + 1);
  }

  saveReservation(reservation: Reservation): void {
    // Stores a copy, like a real database would do.
    this.reservations.set(reservation.id, Reservation.restore(reservation.toSnapshot()));
  }

  findReservationById(id: string): Reservation | null {
    const stored = this.reservations.get(id);
    return stored ? Reservation.restore(stored.toSnapshot()) : null;
  }

  findActiveReservations(roomId: string, date: string): Reservation[] {
    return [...this.reservations.values()]
      .filter((r) => r.isActive && r.roomId === roomId && r.date === date)
      .sort((a, b) => a.startMinutes - b.startMinutes)
      .map((r) => Reservation.restore(r.toSnapshot()));
  }
}
