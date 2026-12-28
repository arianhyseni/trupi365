import type { Muscle } from '../data/muscles';
import { loadOf } from './ownProgram';

// The trainer approved this rule with the review of own programs. Ask before changing it.

/** With fewer pushing sets than this in a week, the balance does not matter yet. */
const ENOUGH_PUSH = 6;

/** Chest exercises, and shoulder presses. Raises for the shoulders are neither pushing nor pulling. */
export const isPush = (id: string, main: Muscle[]) => main.includes('chest') || (main.includes('deltoids') && ['weight', 'body'].includes(loadOf(id)));
export const isPull = (main: Muscle[]) => main.includes('upper-back');

/** More than twice as many pushing sets as pulling ones in a week. */
export const isUneven = (push: number, pull: number) => push >= ENOUGH_PUSH && push > 2 * pull;
