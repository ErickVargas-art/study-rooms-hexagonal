import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Clock, Notification, Notifier } from '../../../core/index.js';

/** Output adapter: appends each notification as a line to a log file. */
export class FileNotifier implements Notifier {
  constructor(
    private readonly logFile: string,
    private readonly clock: Clock,
  ) {}

  notify(n: Notification): void {
    mkdirSync(dirname(this.logFile), { recursive: true });
    const line = [
      this.clock.now().toISOString(),
      n.kind,
      `${n.recipientName} <${n.recipientEmail}>`,
      n.subject,
      n.body,
    ].join(' | ');
    appendFileSync(this.logFile, `${line}\n`, 'utf8');
  }
}
