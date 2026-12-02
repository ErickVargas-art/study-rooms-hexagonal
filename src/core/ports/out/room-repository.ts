import type { Room } from '../../domain/index.js';

/** Output port: where rooms are stored. */
export interface RoomRepository {
  nextRoomId(): string;
  saveRoom(room: Room): void;
  findRoomById(id: string): Room | null;
  findRoomByName(name: string): Room | null;
  findAllRooms(): Room[];
}
