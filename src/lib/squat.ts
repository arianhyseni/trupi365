export type Point = [number, number];

const RAD = Math.PI / 180;
const ease = (x: number) => (1 - Math.cos(Math.PI * x)) / 2;

/** One repetition: 3 s down, 1 s hold, 1 s up, 1 s standing. */
export const REP_SECONDS = 6;

/** Squat depth from 0 (standing) to 1 (bottom) at a moment of the repetition. */
export function depthAt(t: number): number {
  if (t < 3) return ease(t / 3);
  if (t < 4) return 1;
  if (t < 5) return 1 - ease(t - 4);
  return 0;
}

/** The moment on the way down when the squat has this depth. */
export const timeForDepth = (depth: number) => (3 * Math.acos(1 - 2 * depth)) / Math.PI;

/** Joint positions and angles, seen from the side. */
export function squatPose(depth: number) {
  const mix = (from: number, to: number) => from + (to - from) * depth;
  const move = (p: Point, length: number, angle: number): Point => [
    p[0] + length * Math.sin(angle * RAD),
    p[1] - length * Math.cos(angle * RAD),
  ];
  const shin = mix(2, 27);
  const thigh = -mix(3, 77);
  const torso = mix(3, 25);
  const ankle: Point = [150, 288];
  const knee = move(ankle, 70, shin);
  const hip = move(knee, 72, thigh);
  const shoulder = move(hip, 72, torso);
  const head = move(shoulder, 40, mix(4, 12));
  const hand = move(move(shoulder, 23, torso + 90), 12, torso + 180);
  const elbow: Point = [shoulder[0] + 20, shoulder[1] + 38];
  return {
    ankle, knee, hip, shoulder, head, hand, elbow,
    kneeAngle: Math.round(180 - (shin - thigh)),
    hipAngle: Math.round(180 - (torso - thigh)),
  };
}
