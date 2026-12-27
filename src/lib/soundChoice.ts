const SOUND = 'trupi365:rrahjet';

/** Whether classes and the timer make sounds. One choice for both. */
export function readSound(): boolean {
  try { return localStorage.getItem(SOUND) !== 'off'; } catch { return true; }
}

export function writeSound(on: boolean) {
  try { localStorage.setItem(SOUND, on ? 'on' : 'off'); } catch { /* The choice then lasts while the page is open. */ }
}
