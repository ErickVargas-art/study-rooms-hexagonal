import type { RoomView } from './views.js';

export interface RegisterRoomCommand {
  name: string;
  capacity: number;
}

/** Input port - use case 1: registers a room with a unique name and a capacity above zero. */
export interface RegisterRoomUseCase {
  registerRoom(command: RegisterRoomCommand): RoomView;
}
