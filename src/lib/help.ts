/** The guided tours for new members, one for each place where something has to be learned. */
export type TourName = 'week' | 'workout' | 'class';
type State = 'seen' | 'again';

const key = (userId: string) => `trupi365:ndihma:${userId}`;

function read(userId: string): Partial<Record<TourName, State>> {
  try {
    return JSON.parse(localStorage.getItem(key(userId)) ?? 'null') ?? {};
  } catch {
    return {};
  }
}

function keep(userId: string, tours: Partial<Record<TourName, State>>) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(tours));
  } catch {
    // Without storage the tour comes back until the first workout is saved.
  }
}

/** Members without a workout get each tour once. Someone who asked for help gets it again. */
export function isTourDue(userId: string, tour: TourName, isNew: boolean): boolean {
  const state = read(userId)[tour];
  return state === 'again' || (state === undefined && isNew);
}

export const tourSeen = (userId: string, tour: TourName) => keep(userId, { ...read(userId), [tour]: 'seen' });

/** After the help button on "Java ime", the next workout and class explain themselves again too. */
export const askTours = (userId: string) => keep(userId, { week: 'again', workout: 'again', class: 'again' });

export interface Size { width: number; height: number }
export interface Box extends Size { x: number; y: number }

export interface Place {
  /** Where the balloon stands, on the page. */
  x: number;
  y: number;
  /** The side of the target it stands on. Inside when the target fills the screen. */
  side: 'below' | 'above' | 'right' | 'left' | 'inside';
  /** How far along its edge the balloon points at the target. */
  tail: number;
  /** How far the page has to be scrolled to show both. */
  scroll: number;
}

const GAP = 20;
/** Room that stays free at the edges of the screen. */
const EDGE = 12;
/** The tail keeps away from the round corners. */
const CORNER = 34;

const clamp = (value: number, least: number, most: number) => Math.max(least, Math.min(most, value));

/** Finds the place for a balloon beside its target, and the scroll that shows both. The target is measured from the top of the page. */
export function placeBalloon(target: Box, balloon: Size, screen: Size, pageHeight: number): Place {
  const furthest = Math.max(0, pageHeight - screen.height);
  const middleX = target.x + target.width / 2;
  const middleY = target.y + target.height / 2;
  const x = clamp(middleX - balloon.width / 2, EDGE, Math.max(EDGE, screen.width - balloon.width - EDGE));
  const tail = clamp(middleX - x, CORNER, balloon.width - CORNER);

  const both = target.height + GAP + balloon.height;
  if (both + 2 * EDGE <= screen.height) {
    const free = (screen.height - both) / 2;
    const below = target.y + target.height + GAP;
    const scroll = clamp(target.y - free, 0, furthest);
    if (below + balloon.height + EDGE <= scroll + screen.height) return { x, y: below, side: 'below', tail, scroll };
    const above = target.y - GAP - balloon.height;
    return { x, y: above, side: 'above', tail, scroll: clamp(above - free, 0, furthest) };
  }

  const scroll = clamp(middleY - screen.height / 2, 0, furthest);
  const y = clamp(middleY - balloon.height / 2, scroll + EDGE, scroll + screen.height - balloon.height - EDGE);
  const right = target.x + target.width + GAP;
  const left = target.x - GAP - balloon.width;
  const beside = { y, tail: clamp(middleY - y, CORNER, balloon.height - CORNER), scroll };
  if (right + balloon.width + EDGE <= screen.width) return { ...beside, x: right, side: 'right' };
  if (left >= EDGE) return { ...beside, x: left, side: 'left' };
  return { x, y: Math.min(target.y + target.height, scroll + screen.height) - balloon.height - EDGE, side: 'inside', tail, scroll };
}
