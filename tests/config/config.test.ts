import { describe, expect, it } from 'vitest';
import { describeAdapters } from '../../src/config/composition-root.js';
import { loadConfig } from '../../src/config/config.js';

describe('Configurable composition root', () => {
  it('uses the persistent repository, console notifier and system clock by default', () => {
    const text = describeAdapters(loadConfig({}));
    expect(text).toContain('JsonFileStorage');
    expect(text).toContain('Notifier: ConsoleNotifier');
    expect(text).toContain('Clock: SystemClock');
  });

  it('switches adapters only through environment variables', () => {
    const config = loadConfig({ REPOSITORY: 'memory', NOTIFIER: 'file', CLOCK: 'fixed' });
    const text = describeAdapters(config);
    expect(text).toContain('InMemoryStorage');
    expect(text).toContain('FileNotifier');
    expect(text).toContain('FixedClock (2026-12-03T08:00)');
  });

  it('rejects an unknown adapter name', () => {
    expect(() => loadConfig({ NOTIFIER: 'sms' })).toThrow(/Use: console \| file/);
  });
});
