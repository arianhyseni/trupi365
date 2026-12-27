import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { kits, readKit, soundFile, type Accent } from './sounds';

it('has every sound of every kind as a file', () => {
  for (const kit of kits) for (const accent of ['first', 'beat', 'signal', 'countdown'] satisfies Accent[]) {
    expect(soundFile(kit, accent), `${kit}-${accent}`).toMatch(/\.mp3/);
    expect(existsSync(new URL(`../assets/sounds/${kit}-${accent}.mp3`, import.meta.url))).toBe(true);
  }
});

it('starts with the drum until a member chooses', () => expect(readKit()).toBe('drum'));
