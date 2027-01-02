import calendar from '../assets/objects/calendar.webp';
import chat from '../assets/objects/chat.webp';
import food from '../assets/food-round.webp';
import logo from '../assets/objects/logo.webp';
import moon from '../assets/objects/moon.webp';
import program from '../assets/objects/program.webp';
import progress from '../assets/objects/progress.webp';
import stopwatch from '../assets/objects/stopwatch.webp';
import suitcase from '../assets/objects/suitcase.webp';
import test from '../assets/objects/test.webp';
import year from '../assets/objects/year.webp';
import track from '../assets/objects/track.webp';
import kettlebell from '../assets/sports/crossfit-alone.webp';
import kickboard from '../assets/sports/swimming-alone.webp';
import type { PageName } from './pages';

const objects: Partial<Record<PageName, string>> = { calendar, chat, food, progress, travel: suitcase, sleep: moon, own: program, exercises: program, timer: stopwatch, test, year, run: track, swim: kickboard, activities: kettlebell };

/** The object that stands on top of a page. Pages without their own have the logo. */
export const objectOf = (page: PageName | undefined) => (page && objects[page]) ?? logo;
