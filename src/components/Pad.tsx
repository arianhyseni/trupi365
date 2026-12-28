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
  skip: 'M12 10l20 14-20 14ZM37 10v28',
  undo: 'M16 9l-8 8 8 8M8 17h20a11 11 0 0 1 0 22H16',
  message: 'M10 9h28a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-10 7v-7h-2a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4ZM15 18h18M15 26h11',
  minus: 'M9 24h30',
  sliders: 'M8 14h14M34 14h6M28 8v12M8 34h6M26 34h14M20 28v12',
  set: 'M12 18v12M18 12v24M18 24h12M30 12v24M36 18v12M7 24h5M36 24h5',
  flame: 'M24 6c2 8 12 12 12 23a12 12 0 0 1-24 0c0-5 3-8 5-11 1 4 3 5 4 5 2-5 0-11 3-17Z',
  plates: 'M6 24h8M14 8h7v32h-7ZM21 14h7v20h-7ZM28 24h14',
  pen: 'M9 39l3-10L32 9a5 5 0 0 1 7 7L19 36ZM28 13l7 7',
  link: 'M20 28l8-8M22 14l5-5a8.5 8.5 0 0 1 12 12l-5 5M26 34l-5 5A8.5 8.5 0 0 1 9 27l5-5',
  walk: 'M27 8a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM16 24l7-6 6 2 3 6 6 2M25 20l-3 10 7 5 1 8M22 30l-3 6-6 6',
  switch: 'M8 16h30M30 8l8 8-8 8M40 33H10M18 25l-8 8 8 8',
};
