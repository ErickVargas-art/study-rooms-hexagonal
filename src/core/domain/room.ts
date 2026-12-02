import { InvalidRoomError } from './errors.js';

/** Entity: a study room with a unique name and a capacity greater than zero. */
export class Room {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly capacity: number,
  ) {}

  static create(id: string, name: string, capacity: number): Room {
    const cleanName = name.trim();
    if (cleanName.length === 0) {
      throw new InvalidRoomError('El nombre de la sala no puede estar vacío.');
    }
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new InvalidRoomError(
        `La capacidad debe ser un número entero mayor que cero (recibido: ${capacity}).`,
      );
    }
    return new Room(id, cleanName, capacity);
  }

  /** Names are unique without distinguishing upper and lower case. */
  hasName(name: string): boolean {
    return this.name.toLowerCase() === name.trim().toLowerCase();
  }
}
