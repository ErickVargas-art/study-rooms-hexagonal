import { DuplicateRoomNameError, Room } from '../domain/index.js';
import type { RegisterRoomCommand, RegisterRoomUseCase, RoomView } from '../ports/in/index.js';
import type { RoomRepository } from '../ports/out/index.js';
import { toRoomView } from './views.js';

/** Application service that implements use case 1 (register room). */
export class RoomService implements RegisterRoomUseCase {
  constructor(private readonly rooms: RoomRepository) {}

  registerRoom(command: RegisterRoomCommand): RoomView {
    const room = Room.create(this.rooms.nextRoomId(), command.name, command.capacity);
    if (this.rooms.findRoomByName(room.name)) {
      throw new DuplicateRoomNameError(`Ya existe una sala con el nombre "${room.name}".`);
    }
    this.rooms.saveRoom(room);
    return toRoomView(room);
  }
}
