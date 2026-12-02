import { beforeEach, describe, expect, it } from 'vitest';
import { FixedClock } from '../../../src/adapters/out/clock/fixed-clock.js';
import { InMemoryStorage } from '../../../src/adapters/out/persistence/in-memory-storage.js';
import {
  DuplicateRoomNameError,
  OverlappingReservationError,
  PastReservationError,
  ReservationNotActiveError,
  ReservationNotFoundError,
  ReservationService,
  RoomNotFoundError,
  RoomService,
  type ReserveRoomCommand,
} from '../../../src/core/index.js';
import { RecordingNotifier } from '../../support/recording-notifier.js';

let storage: InMemoryStorage;
let notifier: RecordingNotifier;
let rooms: RoomService;
let service: ReservationService;

const command = (changes: Partial<ReserveRoomCommand> = {}): ReserveRoomCommand => ({
  roomName: 'Sala Andina',
  requesterName: 'Ana Quispe',
  requesterEmail: 'ana@uatf.edu.bo',
  date: '2026-12-04',
  startTime: '10:00',
  durationMinutes: 60,
  ...changes,
});

beforeEach(() => {
  storage = new InMemoryStorage();
  notifier = new RecordingNotifier();
  rooms = new RoomService(storage);
  service = new ReservationService(storage, storage, notifier, FixedClock.at('2026-12-03T08:00'));
  rooms.registerRoom({ name: 'Sala Andina', capacity: 6 });
});

describe('RoomService (use case 1)', () => {
  it('registers rooms with a unique name', () => {
    expect(rooms.registerRoom({ name: 'Sala Potosí', capacity: 4 })).toEqual({
      id: '2',
      name: 'Sala Potosí',
      capacity: 4,
    });
    expect(() => rooms.registerRoom({ name: 'sala andina', capacity: 3 })).toThrow(
      DuplicateRoomNameError,
    );
  });
});

describe('ReservationService (use cases 2, 3 and 4)', () => {
  it('reserves a room and notifies the requester', () => {
    const view = service.reserveRoom(command());
    expect(view).toMatchObject({ id: '1', startTime: '10:00', endTime: '11:00', status: 'ACTIVE' });
    expect(notifier.sent).toHaveLength(1);
    expect(notifier.sent[0]).toMatchObject({
      kind: 'RESERVATION_CONFIRMED',
      recipientEmail: 'ana@uatf.edu.bo',
    });
  });

  it('rejects an overlapping reservation and does not notify', () => {
    service.reserveRoom(command());
    expect(() => service.reserveRoom(command({ startTime: '10:30' }))).toThrow(
      OverlappingReservationError,
    );
    expect(notifier.sent).toHaveLength(1);
  });

  it('uses the Clock port to reject reservations in the past', () => {
    expect(() => service.reserveRoom(command({ date: '2026-12-02', startTime: '10:00' }))).toThrow(
      PastReservationError,
    );
  });

  it('fails when the room does not exist', () => {
    expect(() => service.reserveRoom(command({ roomName: 'Sala X' }))).toThrow(RoomNotFoundError);
  });

  it('cancels an active reservation, frees the slot and notifies', () => {
    const { id } = service.reserveRoom(command());
    expect(service.cancelReservation({ reservationId: id }).status).toBe('CANCELLED');
    expect(notifier.sent.map((n) => n.kind)).toEqual([
      'RESERVATION_CONFIRMED',
      'RESERVATION_CANCELLED',
    ]);
    expect(() => service.reserveRoom(command({ startTime: '10:30' }))).not.toThrow();
  });

  it('cannot cancel twice or cancel a reservation that does not exist', () => {
    const { id } = service.reserveRoom(command());
    service.cancelReservation({ reservationId: id });
    expect(() => service.cancelReservation({ reservationId: id })).toThrow(
      ReservationNotActiveError,
    );
    expect(() => service.cancelReservation({ reservationId: '99' })).toThrow(
      ReservationNotFoundError,
    );
  });

  it('returns the agenda of a day with active reservations ordered by time', () => {
    service.reserveRoom(command({ startTime: '15:00' }));
    const { id } = service.reserveRoom(command({ startTime: '09:00' }));
    service.reserveRoom(command({ startTime: '11:00', durationMinutes: 120 }));
    service.reserveRoom(command({ date: '2026-12-05' }));
    service.cancelReservation({ reservationId: id });

    const agenda = service.getAgenda({ roomName: 'sala andina', date: '2026-12-04' });
    expect(agenda.reservations.map((r) => `${r.startTime}-${r.endTime}`)).toEqual([
      '11:00-13:00',
      '15:00-16:00',
    ]);
    expect(agenda).toMatchObject({ closingTime: '18:00', maxDurationHours: 2 });
  });
});
