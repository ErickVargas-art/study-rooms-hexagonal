import type { Notification } from '../../domain/index.js';

/** Output port: sends a notification to the requester (console, log file, e-mail, ...). */
export interface Notifier {
  notify(notification: Notification): void;
}
