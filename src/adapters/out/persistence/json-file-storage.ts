import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { ReservationRepository, RoomRepository } from '../../../core/index.js';
import { Reservation, Room, type ReservationSnapshot } from '../../../core/index.js';

/** Rows stored in the JSON file. They are translated to entities before entering the core. */
interface RoomRow {
  id: string;
  name: string;
  capacity: number;
}

interface ReservationRow {
  id: string;
  room_id: string;
  requester_name: string;
  requester_email: string;
  date: string;
  start: string;
  duration_minutes: number;
  status: 'ACTIVE' | 'CANCELLED';
}

interface DataFile {
  rooms: RoomRow[];
  reservations: ReservationRow[];
}

/** Output adapter: persistent storage in a JSON file, so data survives restarts. */
export class JsonFileStorage implements RoomRepository, ReservationRepository {
  constructor(private readonly filePath: string) {}

  nextRoomId(): string {
    return String(this.read().rooms.length + 1);
  }

  saveRoom(room: Room): void {
    const data = this.read();
    data.rooms = data.rooms.filter((r) => r.id !== room.id);
    data.rooms.push({ id: room.id, name: room.name, capacity: room.capacity });
    this.write(data);
  }

  findRoomById(id: string): Room | null {
    const row = this.read().rooms.find((r) => r.id === id);
    return row ? toRoom(row) : null;
  }

  findRoomByName(name: string): Room | null {
    return this.findAllRooms().find((room) => room.hasName(name)) ?? null;
  }

  findAllRooms(): Room[] {
    return this.read().rooms.map(toRoom);
  }

  nextReservationId(): string {
    return String(this.read().reservations.length + 1);
  }

  saveReservation(reservation: Reservation): void {
    const data = this.read();
    data.reservations = data.reservations.filter((r) => r.id !== reservation.id);
    data.reservations.push(toRow(reservation.toSnapshot()));
    data.reservations.sort((a, b) => Number(a.id) - Number(b.id));
    this.write(data);
  }

  findReservationById(id: string): Reservation | null {
    const row = this.read().reservations.find((r) => r.id === id);
    return row ? toReservation(row) : null;
  }

  findActiveReservations(roomId: string, date: string): Reservation[] {
    return this.read()
      .reservations.filter((r) => r.status === 'ACTIVE' && r.room_id === roomId && r.date === date)
      .map(toReservation)
      .sort((a, b) => a.startMinutes - b.startMinutes);
  }

  private read(): DataFile {
    if (!existsSync(this.filePath)) return { rooms: [], reservations: [] };
    return JSON.parse(readFileSync(this.filePath, 'utf8')) as DataFile;
  }

  /** Writes to a temporary file and renames it, so a crash never leaves a half-written file. */
  private write(data: DataFile): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    renameSync(tmp, this.filePath);
  }
}

function toRoom(row: RoomRow): Room {
  return Room.create(row.id, row.name, row.capacity);
}

function toRow(s: ReservationSnapshot): ReservationRow {
  const h = String(Math.floor(s.startMinutes / 60)).padStart(2, '0');
  const m = String(s.startMinutes % 60).padStart(2, '0');
  return {
    id: s.id,
    room_id: s.roomId,
    requester_name: s.requesterName,
    requester_email: s.requesterEmail,
    date: s.date,
    start: `${h}:${m}`,
    duration_minutes: s.durationMinutes,
    status: s.status,
  };
}

function toReservation(row: ReservationRow): Reservation {
  const [h, m] = row.start.split(':').map(Number) as [number, number];
  return Reservation.restore({
    id: row.id,
    roomId: row.room_id,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    date: row.date,
    startMinutes: h * 60 + m,
    durationMinutes: row.duration_minutes,
    status: row.status,
  });
}
