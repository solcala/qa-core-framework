import { expect, test } from '@playwright/test';
import { createLogger, type LoggerOptions } from '../src/index.js';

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
});
