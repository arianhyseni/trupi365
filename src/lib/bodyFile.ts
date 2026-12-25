import type { Muscle } from '../data/muscles';

/** The muscles in the order of their numbers in ids.webp. 0 is skin, 18 is hair. */
export const bodyParts: Muscle[] = [
  'chest', 'obliques', 'abs', 'biceps', 'triceps', 'neck', 'trapezius', 'deltoids', 'adductors',
  'quadriceps', 'tibialis', 'calves', 'forearm', 'upper-back', 'lower-back', 'gluteal', 'hamstring',
];

export interface BodyMesh {
  /** Centimetres, y up, facing +z. */
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  /** How much light reaches each point, from 0 to 1. */
  light: Float32Array;
  triangles: Uint16Array;
  height: number;
}

/**
 * Reads an unzipped body file: number of points and corners, then one column after the other.
 * Every column holds the difference to the point before, low bytes first, then high bytes.
 */
export function readBody(file: ArrayBuffer): BodyMesh {
  const [points, corners] = new Uint32Array(file, 0, 2);
  const bytes = new Uint8Array(file, 8);
  let at = 0;
  const column = (target: Float32Array, offset: number, step: number, scale: number, wide: boolean) => {
    let value = 0;
    for (let i = 0; i < points; i++) {
      const coded = bytes[at + i] | (wide ? bytes[at + points + i] << 8 : 0);
      value += (coded >> 1) ^ -(coded & 1);
      target[i * step + offset] = value / scale;
    }
    at += wide ? points * 2 : points;
  };
  const positions = new Float32Array(points * 3);
  const normals = new Float32Array(points * 3);
  const uvs = new Float32Array(points * 2);
  const light = new Float32Array(points);
  for (let c = 0; c < 3; c++) column(positions, c, 3, 100, true);
  for (let c = 0; c < 3; c++) column(normals, c, 3, 63, false);
  for (let c = 0; c < 2; c++) column(uvs, c, 2, 8191, true);
  column(light, 0, 1, 127, false);

  // A corner is stored as the distance to the next point that has not been used yet.
  const triangles = new Uint16Array(corners);
  let next = 0;
  for (let i = 0; i < corners; i++) {
    const point = next - (bytes[at + i] | (bytes[at + corners + i] << 8));
    if (point === next) next++;
    triangles[i] = point;
  }

  let height = 0;
  for (let i = 1; i < positions.length; i += 3) height = Math.max(height, positions[i]);
  return { positions, normals, uvs, light, triangles, height };
}
