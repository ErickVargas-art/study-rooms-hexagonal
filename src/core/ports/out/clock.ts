/** Output port: current date and time. The core never reads the system time directly. */
export interface Clock {
  now(): Date;
}
