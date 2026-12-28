import { useState } from 'react';

/** How long to rest between sets: as the plan says, always the same seconds, or 0 for no clock. */
export type RestChoice = 'plan' | number;
export const restChoices: RestChoice[] = ['plan', 30, 60, 90, 120, 180, 0];

const KEY = 'trupi365:pushimi';

function read(): RestChoice {
  try {
    const kept = localStorage.getItem(KEY);
    return restChoices.find((choice) => String(choice) === kept) ?? 'plan';
  } catch {
    return 'plan';
  }
}

/** The choice of this member on this device. */
export function useRestChoice(): [RestChoice, (value: RestChoice) => void] {
  const [choice, setChoice] = useState(read);
  const change = (value: RestChoice) => {
    setChoice(value);
    try { localStorage.setItem(KEY, String(value)); } catch { /* The choice then lasts while the page is open. */ }
  };
  return [choice, change];
}

/** The rest that starts after a set. In a round, the pauses belong to the training, so only turning the clock off changes them. */
export const restSeconds = (planned: number, choice: RestChoice, inRound: boolean): number =>
  (planned === 0 || choice === 0 ? 0 : choice === 'plan' || inRound ? planned : choice);
