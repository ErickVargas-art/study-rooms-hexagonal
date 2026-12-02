import { describe, expect, it } from 'vitest';
import { CliAdapter } from '../../../src/adapters/in/cli/cli-adapter.js';
import { FixedClock } from '../../../src/adapters/out/clock/fixed-clock.js';
import { InMemoryStorage } from '../../../src/adapters/out/persistence/in-memory-storage.js';
import { ReservationService, RoomService } from '../../../src/core/index.js';
import { RecordingNotifier } from '../../support/recording-notifier.js';

function cli() {
  const storage = new InMemoryStorage();
  const reservations = new ReservationService(
    storage,
    storage,
    new RecordingNotifier(),
    FixedClock.at('2026-12-03T08:00'),
  );
  return new CliAdapter(
    {
      registerRoom: new RoomService(storage),
      reserveRoom: reservations,
      cancelReservation: reservations,
      getAgenda: reservations,
    },
    'Erick Vargas Romero',
    [{ name: 'Sala Andina', capacity: 6 }],
  );
}

describe('CliAdapter (input adapter)', () => {
  it('translates console options into commands and shows the owner name', () => {
    const app = cli();
    app.handle('seed', {});
    const result = app.handle('reserve', {
      room: 'Sala Andina',
      name: 'Ana Quispe',
      email: 'ana@uatf.edu.bo',
      date: '2026-12-04',
      start: '16:00',
      duration: '120',
    });
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('RESERVAS DE SALAS DE ESTUDIO - Erick Vargas Romero');
    expect(result.output).toContain('2026-12-04  16:00 - 18:00 (120 min)');
  });

  it('shows business errors as clear messages with exit code 1', () => {
    const app = cli();
    app.handle('seed', {});
    const result = app.handle('reserve', {
      room: 'Sala Andina',
      name: 'Ana',
      email: 'ana@uatf.edu.bo',
      date: '2026-12-04',
      start: '17:00',
      duration: '90',
    });
    expect(result).toEqual({
      exitCode: 1,
      output: 'ERROR: La reserva 17:00-18:30 está fuera del horario de atención (08:00 a 18:00).',
    });
  });

  it('reports missing options', () => {
    expect(cli().handle('agenda', { room: 'Sala Andina' }).output).toBe(
      'ERROR: Falta la opción --date.',
    );
  });
});
