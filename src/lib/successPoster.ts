import { exerciseName } from '../components/ExerciseName';
import { t } from '../i18n';
import { daysBetween } from './goal';
import type { Win } from './memberGuide';
import type { ExerciseRecord } from './records';
import { weightText } from './units';
import { drawLogo, font } from './yearCard';

/** A poster of a success: never a name, the weight of the body or anything about health. */
export interface Poster {
  /** The file name. */
  id: string;
  /** One of the pictures in src/assets/success. */
  scene: string;
  title: string;
  /** The line below, which starts with bold words. */
  strong: string;
  /** With its comma, where one belongs. */
  rest: string;
}

export const posterSizes = { story: { width: 1080, height: 1920 }, post: { width: 1080, height: 1350 } } as const;
export type PosterSize = keyof typeof posterSizes;

// Real 3D renders, 1080 by 1920. They load only when a poster opens.
const scenes = import.meta.glob<string>('../assets/success/*.webp', { import: 'default', query: '?url' });
const sceneOf = (name: string) => scenes[`../assets/success/${name}.webp`];
const hasScene = (name: string) => sceneOf(name) !== undefined;

const afterComma = (text: string) => text && `, ${text}`;

/** How long it took, in weeks and later in months. Nothing for the first days. */
function timeText(from: string, today: string): string {
  const weeks = Math.round(daysBetween(from, today) / 7);
  if (weeks < 2) return '';
  return weeks < 20 ? t('në {count} javë', { count: weeks }) : t('në {count} muaj', { count: Math.round(daysBetween(from, today) / 30.4) });
}

export function posterOfWin(win: Win, today: string): Poster {
  const { kind, id } = win;
  if (kind === 'count') {
    const { count, from } = win;
    if (count === 1) return { id, scene: 'n1', title: t('Nisa!'), strong: t('Stërvitja ime e parë'), rest: '' };
    return { id, scene: hasScene(`n${count}`) ? `n${count}` : 'cup', title: t('S’u ndala.'), strong: t('{count} stërvitje', { count }), rest: timeText(from, today) };
  }
  if (kind === 'weeks') return { id, scene: `w${win.weeks}`, title: t('Pa u ndalur.'), strong: t('{count} javë të plota', { count: win.weeks }), rest: t('radhazi') };
  if (kind === 'half') return { id, scene: 'half', title: t('Po ia dal!'), strong: t('Gjysma e rrugës'), rest: t('drejt qëllimit tim') };
  return { id, scene: 'cup', title: t('E arrita!'), strong: t('Qëllimi im'), rest: afterComma(timeText(win.from, today)) };
}

export function posterOfRecord({ id, name, kind, set }: ExerciseRecord): Poster {
  const title = kind === 'kg' ? weightText(set.kg!) : kind === 'seconds' ? `${set.seconds}\u00a0s` : t('{count} herë', { count: set.reps ?? 0 });
  return { id: `record ${id}`, scene: 'bar', title, strong: t('Rekord i ri'), rest: afterComma(exerciseName(id, name).replace(/ \([^)]*\)$/, '')) };
}

/** The bold words of the line, and the others. */
export const lineOf = ({ strong, rest }: Poster) => [strong, rest && (rest.startsWith(',') ? rest : ` ${rest}`)] as const;

const EDGE = 84;
/** How far down the picture a post starts, so the objects stand in its lower half. */
const CROP: Record<string, number> = { bar: 335, cup: 370 };
const NUMBER_CROP = 326;

async function load(scene: string): Promise<HTMLImageElement> {
  const picture = new Image();
  picture.src = await sceneOf(scene)();
  await picture.decode();
  return picture;
}

/** Draws the poster. The text keeps away from what Instagram puts over a story: the top 250 and the bottom 340 pixels. */
export async function drawPoster(canvas: HTMLCanvasElement, poster: Poster, size: PosterSize): Promise<void> {
  const [strong, rest] = lineOf(poster);
  const [picture] = await Promise.all([load(poster.scene), ...[400, 600, 700, 750].map((weight) => document.fonts.load(font(weight, 40), poster.title + strong + rest))]);
  const { width, height } = posterSizes[size];
  Object.assign(canvas, { width, height });
  const c = canvas.getContext('2d');
  if (!c) throw new Error('The picture cannot be drawn');
  const story = size === 'story';
  c.drawImage(picture, 0, story ? 0 : -(CROP[poster.scene] ?? NUMBER_CROP), width, posterSizes.story.height);

  const shade = c.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgb(0 0 0 / 0.67)');
  shade.addColorStop(0.46, 'rgb(0 0 0 / 0)');
  shade.addColorStop(0.62, 'rgb(0 0 0 / 0)');
  shade.addColorStop(1, 'rgb(0 0 0 / 0.6)');
  c.fillStyle = shade;
  c.fillRect(0, 0, width, height);

  const top = story ? 280 : 70;
  drawLogo(c, EDGE, top, 0.7);
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#fff';
  c.font = font(600, 40);
  c.fillText('Trupi365', EDGE + 82, top + 47);
  c.textAlign = 'right';
  c.globalAlpha = 0.85;
  c.font = font(400, 36);
  c.fillText('trupi365.com', width - EDGE, top + 47);
  c.globalAlpha = 1;
  c.textAlign = 'left';

  /** The largest size up to this one that leaves the text on one line. */
  const fit = (text: string, weight: number, largest: number) => {
    c.font = font(weight, largest);
    return Math.floor(Math.min(largest, (largest * (width - 2 * EDGE)) / c.measureText(text).width));
  };
  const large = story ? 178 : 150;
  const title = fit(poster.title, 750, large);
  c.font = font(750, title);
  c.letterSpacing = `${-0.04 * title}px`;
  const base = top + 76 + (story ? 56 : 34) + large * 0.84;
  c.fillText(poster.title, EDGE - 8, base);
  c.letterSpacing = '0px';

  const line = fit(strong + rest, 700, 48);
  c.font = font(700, line);
  const long = c.measureText(strong).width;
  c.fillText(strong, EDGE, base + 86);
  c.font = font(400, line);
  c.fillText(rest, EDGE + long, base + 86);
}
