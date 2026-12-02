import type { Notification, Notifier } from '../../../core/index.js';

/** Output adapter: prints the notification in the console. */
export class ConsoleNotifier implements Notifier {
  constructor(private readonly print: (line: string) => void = console.log) {}

  notify(n: Notification): void {
    this.print(`[NOTIFICACIÓN] Para: ${n.recipientName} <${n.recipientEmail}> | ${n.subject}`);
    this.print(`               ${n.body}`);
  }
}
