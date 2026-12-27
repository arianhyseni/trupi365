import { useState } from 'react';
import { keepKit, keepSoundOn, readKit, readSoundOn, type Kit } from './sounds';

/** The sound of classes and the timer, null while it is off, and how to change it. One choice for all of them. */
export function useSoundChoice(): [Kit | null, (value: Kit | null) => void] {
  const [sound, setSound] = useState(() => (readSoundOn() ? readKit() : null));
  const change = (value: Kit | null) => {
    setSound(value);
    keepSoundOn(value !== null);
    if (value) keepKit(value);
  };
  return [sound, change];
}
