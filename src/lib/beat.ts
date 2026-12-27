import type { Segment } from './aerobics';

/** What a piece of time needs to have sounds. */
export type Sounding = Pick<Segment, 'seconds' | 'speed' | 'countdown'>;

/** Beats are given to the sound card this many seconds early, so they stay exact. */
const AHEAD = 0.4;
/** Browsers run timers in hidden tabs only once a second. */
const AHEAD_HIDDEN = 2.5;

/** Plays a simple beat made by the browser. It is not a recording, so it needs no licence. */
export class Beat {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  /** Seconds of the class that already have their sounds. */
  private planned = 0;

  /** Call from a button, because browsers allow sound only after a tap. */
  start(elapsed: number) {
    this.stop();
    try {
      this.context ??= new AudioContext();
      void this.context.resume();
      this.output = this.context.createGain();
      this.output.gain.value = 0.7;
      this.output.connect(this.context.destination);
      this.planned = elapsed;
    } catch {
      // Without sound the class still works.
      this.context = this.output = null;
    }
  }

  /** Silences what was already planned. */
  stop() {
    this.output?.disconnect();
    this.output = null;
  }

  close() {
    this.stop();
    void this.context?.close();
    this.context = null;
  }

  /** Plans the sounds up to a little after `elapsed`. Call it often. */
  plan(segments: Sounding[], elapsed: number) {
    if (!this.context || !this.output) return;
    const until = elapsed + (document.hidden ? AHEAD_HIDDEN : AHEAD);
    for (const { at, accent } of soundsBetween(segments, Math.max(this.planned, elapsed), until)) {
      this.play(this.context.currentTime + at - elapsed, accent);
    }
    this.planned = Math.max(this.planned, until);
  }

  private play(at: number, accent: Accent) {
    const sound = this.context!.createOscillator();
    const volume = this.context!.createGain();
    const [from, to, loud, length] = tones[accent];
    sound.type = accent === 'signal' || accent === 'countdown' ? 'sine' : 'triangle';
    sound.frequency.setValueAtTime(from, at);
    sound.frequency.exponentialRampToValueAtTime(to, at + length);
    volume.gain.setValueAtTime(loud, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + length);
    sound.connect(volume).connect(this.output!);
    sound.start(at);
    sound.stop(at + length);
  }
}

/** first: the first of 8 beats. signal: something new starts in a part without a beat. countdown: the last three seconds of a rest. */
type Accent = 'first' | 'beat' | 'signal' | 'countdown';
/** Pitch at the start and end, loudness and seconds. */
const tones: Record<Accent, [number, number, number, number]> = {
  first: [330, 90, 1, 0.16],
  beat: [190, 60, 0.75, 0.13],
  signal: [660, 660, 0.4, 0.35],
  countdown: [440, 440, 0.3, 0.12],
};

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
