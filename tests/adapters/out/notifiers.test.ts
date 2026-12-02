import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FixedClock } from '../../../src/adapters/out/clock/fixed-clock.js';
import { SystemClock } from '../../../src/adapters/out/clock/system-clock.js';
import { ConsoleNotifier } from '../../../src/adapters/out/notification/console-notifier.js';
import { FileNotifier } from '../../../src/adapters/out/notification/file-notifier.js';
import type { Notification } from '../../../src/core/index.js';

const notification: Notification = {
  kind: 'RESERVATION_CONFIRMED',
  recipientName: 'Ana Quispe',
  recipientEmail: 'ana@uatf.edu.bo',
  subject: 'Reserva #1 confirmada',
  body: 'Hola Ana Quispe, tu reserva está confirmada.',
};

describe('Notifier adapters', () => {
  it('ConsoleNotifier prints the recipient, subject and body', () => {
    const lines: string[] = [];
    new ConsoleNotifier((line) => lines.push(line)).notify(notification);
    expect(lines[0]).toBe(
      '[NOTIFICACIÓN] Para: Ana Quispe <ana@uatf.edu.bo> | Reserva #1 confirmada',
    );
    expect(lines[1]).toContain('tu reserva está confirmada');
  });

  it('FileNotifier appends one line per notification to the log file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'notifier-'));
    const log = join(dir, 'logs', 'notifications.log');
    const notifier = new FileNotifier(log, FixedClock.at('2026-12-03T08:00'));
    notifier.notify(notification);
    notifier.notify({ ...notification, kind: 'RESERVATION_CANCELLED' });

    const lines = readFileSync(log, 'utf8').trim().split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('RESERVATION_CONFIRMED | Ana Quispe <ana@uatf.edu.bo>');
    expect(lines[1]).toContain('RESERVATION_CANCELLED');
    rmSync(dir, { recursive: true, force: true });
  });
});

describe('Clock adapters', () => {
  it('FixedClock always returns the configured moment; SystemClock returns the real time', () => {
    const fixed = FixedClock.at('2026-12-03T08:00');
    expect(fixed.now().getHours()).toBe(8);
    expect(fixed.now()).toEqual(fixed.now());
    expect(Math.abs(new SystemClock().now().getTime() - Date.now())).toBeLessThan(1000);
  });
});
