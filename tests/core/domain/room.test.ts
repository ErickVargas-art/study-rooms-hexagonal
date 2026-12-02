import { describe, expect, it } from 'vitest';
import { InvalidRoomError, Room } from '../../../src/core/domain/index.js';

describe('Room entity', () => {
  it('creates a room and compares names without case', () => {
    const room = Room.create('1', '  Sala Andina ', 6);
    expect(room.name).toBe('Sala Andina');
    expect(room.hasName('sala andina')).toBe(true);
  });

  it.each([0, -2, 2.5])('rejects a capacity that is not a positive integer (%s)', (capacity) => {
    expect(() => Room.create('1', 'Sala Andina', capacity)).toThrow(InvalidRoomError);
  });
});
