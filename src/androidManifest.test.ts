import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const permissions = (path: string, part = '') => [...readFileSync(path, 'utf8').matchAll(/<uses-permission[^>]*"android\.permission\.(health\.\w+)"([^>]*)>/g)].filter((m) => m[2].includes(part)).map((m) => m[1]);
const ours = 'android/app/src/main/AndroidManifest.xml';
const removed = permissions(ours, 'tools:node="remove"');

// Google Play compares these with the health declaration. More of them, and an update can be refused.
it('asks for no more health data than the watch needs', () => {
  const kept = permissions(ours).filter((name) => !removed.includes(name));
  expect(kept.map((name) => name.replace('health.READ_', '')).sort()).toEqual(['ACTIVE_CALORIES_BURNED', 'DISTANCE', 'EXERCISE', 'HEART_RATE', 'STEPS', 'TOTAL_CALORIES_BURNED']);
  const plugin = permissions('node_modules/@capgo/capacitor-health/android/src/main/AndroidManifest.xml');
  expect(plugin.length).toBeGreaterThan(6);
  expect(plugin.filter((name) => !removed.includes(name) && !kept.includes(name))).toEqual([]);
});
