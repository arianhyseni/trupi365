/** The sounds a member can choose from, for the beat, the countdown and the start of each part. */
export const kits = ['drum', 'wood', 'marimba', 'boxing'] as const;
export type Kit = (typeof kits)[number];

/** first: the first of 8 beats. signal: something new starts in a part without a beat. countdown: the last three seconds of a rest. */
export type Accent = 'first' | 'beat' | 'signal' | 'countdown';
export type KitSounds = Record<Accent, AudioBuffer>;

// Never inline: the security rules of the site allow loading only from its own address.
const files = import.meta.glob<string>('../assets/sounds/*.mp3', { eager: true, query: '?url&no-inline', import: 'default' });
export const soundFile = (kit: Kit, accent: Accent): string => files[`../assets/sounds/${kit}-${accent}.mp3`];

const loaded = new Map<Kit, Promise<KitSounds>>();

/** Loads each kind once. After a lost connection the next call tries again. */
export function loadKit(kit: Kit): Promise<KitSounds> {
  const before = loaded.get(kit);
  if (before) return before;
  const load = async (): Promise<KitSounds> => {
    // This context only reads the files, so it needs no tap first.
    const reader = new OfflineAudioContext(1, 1, 44100);
    const one = async (accent: Accent) => {
      const answer = await fetch(soundFile(kit, accent));
      if (!answer.ok) throw new Error(`Sound ${kit}-${accent}: ${answer.status}`);
      return reader.decodeAudioData(await answer.arrayBuffer());
    };
    const [first, beat, signal, countdown] = await Promise.all([one('first'), one('beat'), one('signal'), one('countdown')]);
    return { first, beat, signal, countdown };
  };
  const promise = load();
  loaded.set(kit, promise);
  promise.catch(() => loaded.delete(kit));
  return promise;
}

const KIT = 'trupi365:zeri';
const ON = 'trupi365:rrahjet';

const read = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* The choice then lasts while the page is open. */ }
};

let chosen: Kit | null = null;
/** The kind this member chose on this device. */
export const readKit = (): Kit => chosen ?? kits.find((kit) => kit === read(KIT)) ?? 'drum';
export function keepKit(kit: Kit) {
  chosen = kit;
  write(KIT, kit);
}

/** Classes can also run without sound. */
export const readSoundOn = (): boolean => read(ON) !== 'off';
export const keepSoundOn = (on: boolean) => write(ON, on ? 'on' : 'off');
