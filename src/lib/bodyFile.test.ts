import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { muscleNames } from '../data/muscles';
import { bodyParts, readBody } from './bodyFile';

describe('3D bodies', () => {
  it('have every muscle once', () => {
    expect([...bodyParts].sort()).toEqual(Object.keys(muscleNames).sort());
  });

  it.each(['male', 'female'])('%s file holds a whole body', (name) => {
    const file = gunzipSync(readFileSync(`src/assets/body/${name}.bin`));
    const body = readBody(new Uint8Array(file).buffer);
    const points = body.light.length;
    expect(body.height).toBeGreaterThan(150);
    expect(body.height).toBeLessThan(185);
    expect(body.triangles.reduce((a, b) => Math.max(a, b))).toBe(points - 1);
    expect(body.uvs.every((value) => value >= 0 && value <= 1)).toBe(true);
    for (let i = 0; i < points; i += 97) {
      expect(Math.hypot(...body.normals.subarray(i * 3, i * 3 + 3))).toBeCloseTo(1, 1);
    }
  });
});
