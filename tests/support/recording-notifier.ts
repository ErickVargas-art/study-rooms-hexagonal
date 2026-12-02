import type { Notification, Notifier } from '../../src/core/index.js';

/** Test double that remembers the notifications sent by the core. */
export class RecordingNotifier implements Notifier {
  readonly sent: Notification[] = [];

  notify(notification: Notification): void {
    this.sent.push(notification);
  }
}
