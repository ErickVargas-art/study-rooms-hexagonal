import type { Clock } from '../../../core/index.js';

/** Output adapter: a clock that always returns the same moment (used by the tests). */
export class FixedClock implements Clock {
  constructor(private readonly moment: Date) {}

  /** Builds the clock from a local ISO date-time such as "2026-12-03T08:00". */
  static at(isoLocal: string): FixedClock {
    const moment = new Date(isoLocal);
    if (Number.isNaN(moment.getTime())) {
      throw new Error(`Fecha y hora fija inválida: "${isoLocal}".`);
    }
    return new FixedClock(moment);
  }

  now(): Date {
    return new Date(this.moment);
  }
}
