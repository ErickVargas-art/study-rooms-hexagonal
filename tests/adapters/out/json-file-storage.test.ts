import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FixedClock } from '../../../src/adapters/out/clock/fixed-clock.js';
import { JsonFileStorage } from '../../../src/adapters/out/persistence/json-file-storage.js';
import { ReservationService, RoomService } from '../../../src/core/index.js';
import { RecordingNotifier } from '../../support/recording-notifier.js';

let dir: string;
let file: string;

const servicesOn = (storage: JsonFileStorage) => ({
  rooms: new RoomService(storage),
  reservations: new ReservationService(
    storage,
    storage,
    new RecordingNotifier(),
    FixedClock.at('2026-12-03T08:00'),
  ),
});

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'study-rooms-'));
  file = join(dir, 'data', 'study-rooms.json');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('JsonFileStorage (integration)', () => {
  it('keeps rooms and reservations after the system is restarted', () => {
    const first = servicesOn(new JsonFileStorage(file));
    first.rooms.registerRoom({ name: 'Sala Cerro Rico', capacity: 10 });
    const { id } = first.reservations.reserveRoom({
      roomName: 'Sala Cerro Rico',
      requesterName: 'Luis Mamani',
      requesterEmail: 'luis@uatf.edu.bo',
      date: '2026-12-04',
      startTime: '14:00',
      durationMinutes: 90,
    });

    // A new instance simulates closing and opening the system again.
    const second = servicesOn(new JsonFileStorage(file));
    expect(second.reservations.listRooms()).toEqual([
      { id: '1', name: 'Sala Cerro Rico', capacity: 10 },
    ]);
    const agenda = second.reservations.getAgenda({
      roomName: 'Sala Cerro Rico',
      date: '2026-12-04',
    });
    expect(agenda.reservations).toMatchObject([{ id, startTime: '14:00', endTime: '15:30' }]);

    second.reservations.cancelReservation({ reservationId: id });
    const third = servicesOn(new JsonFileStorage(file));
    expect(
      third.reservations.getAgenda({ roomName: 'Sala Cerro Rico', date: '2026-12-04' })
        .reservations,
    ).toEqual([]);
  });

  it('stores database-like rows, not entities', () => {
    const app = servicesOn(new JsonFileStorage(file));
    app.rooms.registerRoom({ name: 'Sala Potosí', capacity: 4 });
    app.reservations.reserveRoom({
      roomName: 'Sala Potosí',
      requesterName: 'Ana',
      requesterEmail: 'ANA@UATF.EDU.BO',
      date: '2026-12-04',
      startTime: '08:00',
      durationMinutes: 30,
    });
    const raw = JSON.parse(readFileSync(file, 'utf8'));
    expect(raw.reservations[0]).toEqual({
      id: '1',
      room_id: '1',
      requester_name: 'Ana',
      requester_email: 'ana@uatf.edu.bo',
      date: '2026-12-04',
      start: '08:00',
      duration_minutes: 30,
      status: 'ACTIVE',
    });
  });
});
