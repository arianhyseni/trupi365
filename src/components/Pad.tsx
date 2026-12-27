import type { ComponentProps } from 'react';
import { Link } from 'react-router';

interface Look {
  label: string;
  /** Lines on a 48 by 48 grid. */
  icon: string;
  /** Something waits here for the member. */
  waiting?: boolean;
}

const Face = ({ label, icon, waiting }: Look) => (
  <>
    <span data-waiting={waiting}><svg viewBox="0 0 48 48" aria-hidden="true"><path d={icon} pathLength="100" /></svg></span>
    {label}
  </>
);

/** A square button with an icon and one word below it. Several of them go in a "pads" block. */
export const Pad = ({ label, icon, waiting, ...button }: Look & Omit<ComponentProps<'button'>, 'children'>) => <button type="button" className="pad" {...button}><Face {...{ label, icon, waiting }} /></button>;
export const PadLink = ({ label, icon, waiting, ...link }: Look & Omit<ComponentProps<typeof Link>, 'children'>) => <Link className="pad" {...link}><Face {...{ label, icon, waiting }} /></Link>;

export const padIcons = {
  shoe: 'M6 35V18c4 4 9 4 11.5 0L21 16l10 10c4 1.5 11 2 11 9ZM6 42h36M24.5 24l3.5-2.5M28.5 28l3.5-2.5',
  heart: 'M24 41C12 33 5 26 5 17.5A9.5 9.5 0 0 1 24 14a9.5 9.5 0 0 1 19 3.5C43 26 36 33 24 41ZM10 24h8l4-7 5 12 3-5h8',
  house: 'M6 22L24 7l18 15M11 18.5V41h26V18.5M17 31h14M17 26v10M31 26v10M13.5 28.5v5M34.5 28.5v5',
  badge: 'M24 5l5 4 6.4-.4 1.6 6.2 5 4-2.4 6 1.3 6.3-5.5 3.3L33 40l-9-3-9 3-2.4-5.6L7 31.1l1.4-6.3-2.4-6 5-4 1.6-6.2 6.4.4ZM16.5 22.5l5.5 5.5 10-10.5',
  moon: 'M40 29A17 17 0 0 1 19 8 17 17 0 1 0 40 29ZM31 8h8l-8 9h8',
  food: 'M10 38C8 20 18 9 40 8c1 22-10 32-26 29M10 42c2-10 8-17 18-22',
  suitcase: 'M10 15h28a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V19a4 4 0 0 1 4-4ZM17 15v-4a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v4M15 15v26M33 15v26',
  days: 'M12 10h24a5 5 0 0 1 5 5v21a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5ZM7 19h34M16 6v8M32 6v8M17 30l5 5 9-10',
  split: 'M24 24V6a18 18 0 1 1-15.6 27ZM18 21L18 7.2A18 18 0 0 0 5.5 27Z',
  list: 'M8 12l3 3 5-6M22 12h18M8 24l3 3 5-6M22 24h18M8 36l3 3 5-6M22 36h18',
  dial: 'M24 6a18 18 0 1 1 0 36 18 18 0 0 1 0-36ZM24 16a8 8 0 1 1 0 16 8 8 0 0 1 0-16ZM24 6v10M8.4 15l8.7 5M39.6 15l-8.7 5M24 32v10',
  flag: 'M13 42V7M13 9c9-5 14 5 24 0v18c-10 5-15-5-24 0',
  timer: 'M24 11a16 16 0 1 1 0 32 16 16 0 0 1 0-32ZM19 5h10M24 5v6M37 13l3 3M24 27V18M24 27l6 4',
  plus: 'M24 9v30M9 24h30',
  undo: 'M16 9l-8 8 8 8M8 17h20a11 11 0 0 1 0 22H16',
  message: 'M10 9h28a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-10 7v-7h-2a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4ZM15 18h18M15 26h11',
  switch: 'M8 16h30M30 8l8 8-8 8M40 33H10M18 25l-8 8 8 8',
};
