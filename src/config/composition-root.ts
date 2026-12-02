import { CliAdapter } from '../adapters/in/cli/cli-adapter.js';
import { FixedClock } from '../adapters/out/clock/fixed-clock.js';
import { SystemClock } from '../adapters/out/clock/system-clock.js';
import { ConsoleNotifier } from '../adapters/out/notification/console-notifier.js';
import { FileNotifier } from '../adapters/out/notification/file-notifier.js';
import { InMemoryStorage } from '../adapters/out/persistence/in-memory-storage.js';
import { JsonFileStorage } from '../adapters/out/persistence/json-file-storage.js';
import {
  ReservationService,
  RoomService,
  type Clock,
  type Notifier,
  type ReservationRepository,
  type RoomRepository,
} from '../core/index.js';
import { OWNER_NAME, type AppConfig } from './config.js';
import { SAMPLE_ROOMS } from './sample-data.js';

/**
 * Composition root: the only place, outside the core, where the adapters are chosen
 * (by configuration) and plugged into the ports.
 */
export function buildCli(config: AppConfig): CliAdapter {
  const storage: RoomRepository & ReservationRepository =
    config.repository === 'memory' ? new InMemoryStorage() : new JsonFileStorage(config.dataFile);

  const clock: Clock =
    config.clock === 'fixed' ? FixedClock.at(config.fixedNow) : new SystemClock();

  const notifier: Notifier =
    config.notifier === 'file'
      ? new FileNotifier(config.notificationLog, clock)
      : new ConsoleNotifier();

  const reservations = new ReservationService(storage, storage, notifier, clock);

  return new CliAdapter(
    {
      registerRoom: new RoomService(storage),
      reserveRoom: reservations,
      cancelReservation: reservations,
      getAgenda: reservations,
    },
    OWNER_NAME,
    SAMPLE_ROOMS,
  );
}

export function describeAdapters(config: AppConfig): string {
  return [
    'Adaptadores activos (composition root):',
    `  ReservationRepository / RoomRepository: ${config.repository === 'memory' ? 'InMemoryStorage' : `JsonFileStorage (${config.dataFile})`}`,
    `  Notifier: ${config.notifier === 'file' ? `FileNotifier (${config.notificationLog})` : 'ConsoleNotifier'}`,
    `  Clock: ${config.clock === 'fixed' ? `FixedClock (${config.fixedNow})` : 'SystemClock'}`,
  ].join('\n');
}
