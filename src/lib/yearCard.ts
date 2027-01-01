import { exerciseName } from '../components/ExerciseName';
import { t } from '../i18n';
import { readUnit, totalNumber } from './units';
import { GRID, spotsOf, type DayKind, type YearDay, type YearSummary } from './year';

/** Big enough for a story or a post, 4 by 5. */
export const CARD = { width: 1080, height: 1350 };
const EDGE = 84;

const shortMonths = [t('jan'), t('shk'), t('mars'), t('pri'), t('maj'), t('qer'), t('korr'), t('gush'), t('sht'), t('tet'), t('nën'), t('dhj')];

const HOUR = 60;
/** The label of "{count} orë" without its number, so the number can be large. */
export const labelOf = (text: string) => text.replace(/^\S+\s/, '');

/** What the picture says. Nothing about the weight of the member, health or sleep, and no name. */
export function cardFacts({ workouts, minutes, strongest }: YearSummary): { value: string; label: string }[] {
  const hours = Math.round(minutes / HOUR);
  return [
    { value: String(workouts), label: labelOf(t('{count} stërvitje', { count: workouts })) },
    // Without any minutes written down there is no time to show.
    ...(minutes >= HOUR ? [{ value: String(hours), label: labelOf(t('{count} orë', { count: hours })) }]
      : minutes > 0 ? [{ value: String(minutes), label: labelOf(t('{count} minuta', { count: minutes })) }] : []),
    ...(strongest === null ? [] : [{ value: shortMonths[strongest], label: t('muaji më i fortë') }]),
  ];
}

/** The weight lifted and the exercises done most, in one line each. */
export const cardLines = ({ kg, top }: YearSummary): string[] => [
  ...(kg > 0 ? [t('{weight} të ngritura', { weight: `${totalNumber(kg)}\u00a0${readUnit()}` })] : []),
  ...(top.length ? [top.slice(0, 2).map((e) => exerciseName(e.id, e.name).replace(/ \([^)]*\)$/, '')).join(', ')] : []),
];

export const font = (weight: number, size: number) => `${weight} ${size}px "Geologica Variable", "Segoe UI", sans-serif`;

const LOGO = {
  lit: 'M52.4 3.3L89.1 24.6L70.1 35.6L52.4 25.3Z',
  rest: 'M91.5 28.7L91.5 71.2L72.5 60.2L72.5 39.7ZM89.1 75.3L52.4 96.6L52.4 74.6L70.1 64.3ZM47.6 96.6L10.8 75.3L29.8 64.3L47.6 74.6ZM8.4 71.2L8.4 28.7L27.4 39.7L27.4 60.2ZM10.8 24.6L47.6 3.3L47.6 25.3L29.8 35.6Z',
};

/** Our sign with its left top corner here. At scale 1 it is about 84 wide and 95 high. */
export function drawLogo(c: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.translate(-8, -2);
  c.fillStyle = '#e0641c';
  c.fill(new Path2D(LOGO.lit));
  c.fillStyle = '#fff';
  c.fill(new Path2D(LOGO.rest));
  c.restore();
}

/** Draws the picture of the year in the color of the sport. */
export async function drawYearCard(canvas: HTMLCanvasElement, title: string, days: YearDay[], summary: YearSummary): Promise<void> {
  await Promise.all([500, 600].map((weight) => document.fonts.load(font(weight, 40), title)));
  Object.assign(canvas, CARD);
  const c = canvas.getContext('2d');
  if (!c) throw new Error('The picture cannot be drawn');
  const hue = Number(getComputedStyle(canvas).getPropertyValue('--h')) || 240;
  const { width, height } = CARD;
  const soft = `oklch(0.82 0.035 ${hue})`;

  c.fillStyle = `oklch(0.16 0.024 ${hue})`;
  c.fillRect(0, 0, width, height);
  c.save();
  c.translate(width / 2, height * 0.46);
  c.scale(1, 0.83);
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, width * 0.9);
  glow.addColorStop(0, `oklch(0.33 0.075 ${hue})`);
  glow.addColorStop(1, `oklch(0.33 0.075 ${hue} / 0)`);
  c.fillStyle = glow;
  c.fillRect(-width / 2, -height, width, height * 2);
  c.restore();

  c.textBaseline = 'alphabetic';
  c.fillStyle = `oklch(0.965 0.012 ${hue})`;
  c.font = font(500, 90);
  c.letterSpacing = '-2.7px';
  c.fillText(title, EDGE, 166);

  const cell = (width - 2 * EDGE) / GRID.width;
  const colors: Record<DayKind, string> = {
    trained: `oklch(0.84 0.115 ${hue})`, short: `oklch(0.6 0.13 ${hue})`, rest: `oklch(0.36 0.045 ${hue})`, ahead: `oklch(0.27 0.035 ${hue})`,
  };
  const top = 330;
  spotsOf(days.length).forEach(({ x, y }, i) => {
    c.fillStyle = colors[days[i].kind];
    c.beginPath();
    c.roundRect(EDGE + x * cell, top + y * cell, cell * 0.88, cell * 0.88, cell * 0.2);
    c.fill();
  });

  const facts = cardFacts(summary);
  facts.forEach(({ value, label }, i) => {
    const x = EDGE + (i * (width - 2 * EDGE + 36)) / 3;
    c.fillStyle = '#fff';
    c.font = font(600, 108);
    c.letterSpacing = '-5px';
    c.fillText(value, x, 910);
    c.fillStyle = soft;
    c.font = font(400, 33);
    c.letterSpacing = '0px';
    c.fillText(label, x, 962);
  });

  cardLines(summary).forEach((line, i) => {
    c.fillStyle = i ? soft : '#fff';
    c.font = font(i ? 400 : 600, i ? 33 : 44);
    c.fillText(line, EDGE, 1056 + i * 56, width - 2 * EDGE);
  });

  drawLogo(c, EDGE, 1200, 0.68);
  c.fillStyle = '#fff';
  c.font = font(600, 45);
  c.letterSpacing = '-0.9px';
  c.fillText('Trupi365', EDGE + 76, 1249);
  c.fillStyle = soft;
  c.font = font(400, 36);
  c.letterSpacing = '0px';
  c.textAlign = 'right';
  c.fillText('trupi365.com', width - EDGE, 1247);
}

export const pictureOf = (canvas: HTMLCanvasElement, name: string): Promise<File> => new Promise((resolve, reject) => {
  canvas.toBlob((blob) => (blob ? resolve(new File([blob], name, { type: 'image/png' })) : reject(new Error('The picture is empty'))), 'image/png');
});
