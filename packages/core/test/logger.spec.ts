import { expect, test } from '@playwright/test';
import { createLogger, type LoggerOptions } from '../src/index.js';
import { withEnv } from './helpers.js';

function capture(level: NonNullable<LoggerOptions['level']>) {
  const lines: string[] = [];
  const log = createLogger('tests', { level, sink: (_level, line) => lines.push(line) });
  return { log, lines };
}

test.describe('createLogger', { tag: '@core' }, () => {
  test('prints level and scope, and hides messages below the level', () => {
    const { log, lines } = capture('info');

    log.debug('hidden');
    log.info('shown');
    log.error('also shown');

    expect(lines).toEqual(['INFO  [tests] shown', 'ERROR [tests] also shown']);
  });

  test('child loggers extend the scope and keep the level', () => {
    const { log, lines } = capture('warn');

    log.child('api').info('hidden');
    log.child('api').warn('slow response');

    expect(lines).toEqual(['WARN  [tests:api] slow response']);
  });

  test('silent prints nothing', () => {
    const { log, lines } = capture('silent');

    log.error('nothing');

    expect(lines).toEqual([]);
  });

  test('normalizes LOG_LEVEL and forwards details through nested child loggers', () => {
    const entries: Parameters<NonNullable<LoggerOptions['sink']>>[] = [];
    const detail = { status: 503 };
    const log = withEnv({ LOG_LEVEL: ' DeBuG ' }, () =>
      createLogger('tests', { sink: (...entry) => entries.push(entry) }),
    );

    withEnv({ LOG_LEVEL: 'silent' }, () => {
      log.child('api').child('retry').debug('request failed', detail, 2);
    });

    expect(entries).toEqual([['debug', 'DEBUG [tests:api:retry] request failed', [detail, 2]]]);
  });

  for (const level of [undefined, 'bogus', 'constructor']) {
    test(`defaults to info when LOG_LEVEL is ${level ?? 'unset'}`, () => {
      const lines: string[] = [];
      const log = withEnv({ LOG_LEVEL: level }, () =>
        createLogger('tests', { sink: (_level, line) => lines.push(line) }),
      );

      log.debug('hidden');
      log.info('shown');

      expect(lines).toEqual(['INFO  [tests] shown']);
    });
  }

  test('an explicit level overrides LOG_LEVEL', () => {
    const { log, lines } = withEnv({ LOG_LEVEL: 'silent' }, () => capture('error'));

    log.warn('hidden');
    log.error('shown');

    expect(lines).toEqual(['ERROR [tests] shown']);
  });
});
