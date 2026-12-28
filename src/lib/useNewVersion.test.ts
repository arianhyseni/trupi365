import { expect, test } from 'vitest';
import { appFile } from './useNewVersion';

test('the version of the site is the name of the file it starts with', () => {
  expect(appFile('<script src="/reload.js"></script><script type="module" crossorigin src="/assets/index-Ab1.js"></script>')).toBe('/assets/index-Ab1.js');
  expect(appFile('<script type="module" src="/src/main.tsx"></script>')).toBeNull();
});
