import type { Segment } from './aerobics';
import { loadKit, readKit, type Accent, type Kit, type KitSounds } from './sounds';

/** What a piece of time needs to have sounds. */
export type Sounding = Pick<Segment, 'seconds' | 'speed' | 'countdown'>;

/** Beats are given to the sound card this many seconds early, so they stay exact. */
const AHEAD = 0.4;
/** Browsers run timers in hidden tabs only once a second. */
const AHEAD_HIDDEN = 2.5;
/** A sound that is late by less than this is still played, at once. */
const LATE = 0.15;

/** What a member hears when trying a kind of sound: four beats, then the start signal. */
const SAMPLE: [number, Accent][] = [[0, 'first'], [0.5, 'beat'], [1, 'beat'], [1.5, 'beat'], [2, 'signal']];

/** Plays the beat, countdown and signals in the kind of sound the member chose. */
export class Beat {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  /** Seconds of the class that already have their sounds. */
  private planned = 0;
  /** Missing until the files are here. The class goes on without sound until then. */
  private sounds: KitSounds | null = null;

  /** Call from a button, because browsers allow sound only after a tap. */
  start(elapsed: number, kit: Kit = readKit()): Promise<void> {
    this.stop();
    this.sounds = null;
    try {
      this.context ??= new AudioContext();
      void this.context.resume();
      this.output = this.context.createGain();
      this.output.gain.value = 0.9;
      this.output.connect(this.context.destination);
      this.planned = elapsed;
    } catch {
      // Without sound the class still works.
      this.context = this.output = null;
    }
    const { output } = this;
    return loadKit(kit).then(
      // Another start or a stop can have come in between.
      (sounds) => { if (output && output === this.output) this.sounds = sounds; },
      () => { /* No connection. The class still works. */ },
    );
  }

  /** Lets the member hear a kind of sound. Call from a button. */
  async sample(kit: Kit) {
    await this.start(0, kit);
    if (!this.context || !this.sounds) return;
    const from = this.context.currentTime + 0.05;
    for (const [at, accent] of SAMPLE) this.play(from + at, accent);
  }

  /** Lets the sound start when the browser held it back. Call from a tap. */
  wake() {
    if (this.context?.state === 'suspended') void this.context.resume();
  }

  /** Silences what was already planned. */
  stop() {
    this.output?.disconnect();
    this.output = null;
    this.sounds = null;
  }

  close() {
    this.stop();
    void this.context?.close();
    this.context = null;
  }

  /** Plans the sounds up to a little after `elapsed`. Call it often. */
  plan(segments: Sounding[], elapsed: number) {
    if (!this.context || !this.output || !this.sounds) return;
    const until = elapsed + (document.hidden ? AHEAD_HIDDEN : AHEAD);
    // The clock has already moved a little at the first call, and the sound right at the start still counts.
    const from = elapsed - this.planned < LATE ? this.planned : elapsed;
    for (const { at, accent } of soundsBetween(segments, from, until)) {
      this.play(Math.max(0, this.context.currentTime + at - elapsed), accent);
    }
    this.planned = Math.max(this.planned, until);
  }

  private play(at: number, accent: Accent) {
    const sound = this.context!.createBufferSource();
    sound.buffer = this.sounds![accent];
    sound.connect(this.output!);
    sound.start(at);
  }
}

/** The sounds from one moment of the class up to another. */
export function soundsBetween(segments: Sounding[], from: number, until: number): { at: number; accent: Accent }[] {
  const sounds: { at: number; accent: Accent }[] = [];
  let start = 0;
  for (const { seconds, speed, countdown } of segments) {
    if (start >= until) break;
    if (start + seconds > from) {
      if (speed) {
        const beat = 60 / speed;
        // A beat on the border belongs to the later piece, also when the numbers are not exact.
        const beatAt = (time: number) => Math.max(0, Math.ceil((time - start) / beat - 1e-6));
        const end = Math.min(Math.round(seconds / beat), beatAt(until));
        for (let n = beatAt(from); n < end; n++) sounds.push({ at: start + n * beat, accent: n % 8 ? 'beat' : 'first' });
      } else {
        if (start >= from) sounds.push({ at: start, accent: 'signal' });
        for (let left = 3; countdown && left > 0; left--) {
          const at = start + seconds - left;
          if (at >= from && at < until) sounds.push({ at, accent: 'countdown' });
        }
      }
    }
    start += seconds;
  }
  return sounds;
}
