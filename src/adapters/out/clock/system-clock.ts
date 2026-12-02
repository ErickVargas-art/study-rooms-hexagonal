import type { Clock } from '../../../core/index.js';

/** Output adapter: real time of the operating system. */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
