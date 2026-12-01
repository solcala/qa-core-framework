import { expect, test } from '@playwright/test';

test.describe('published package', { tag: '@core' }, () => {
  test('resolves through its exports map to the built dist (run `npm run build` first)', async () => {
    const core = await import('@solcala/qa-core');

    expect(Object.keys(core)).toEqual(
      expect.arrayContaining([
        'test',
        'expect',
        'defineQaConfig',
        'qaProjects',
        'withAuth',
        'authStatePath',
        'defineEnv',
        'env',
        'EnvError',
        'z',
        'createLogger',
      ]),
    );
    expect(import.meta.resolve('@solcala/qa-core')).toMatch(/packages\/core\/dist\/index\.js$/);
    expect(core.test).toBe(test);
    expect(core.expect).toBe(expect);
  });
});
