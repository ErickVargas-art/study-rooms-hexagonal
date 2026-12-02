import type { RegisterRoomCommand } from '../core/index.js';

/** The 3 example rooms of this system (command "seed"). */
export const SAMPLE_ROOMS: RegisterRoomCommand[] = [
  { name: 'Sala Andina', capacity: 6 },
  { name: 'Sala Potosí', capacity: 4 },
  { name: 'Sala Cerro Rico', capacity: 10 },
];
