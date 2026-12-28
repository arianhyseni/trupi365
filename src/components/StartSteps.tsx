import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { equipmentOptions, goals, healthQuestions, levels, type Goal, type Profile, type ProfileAnswers, type Sport } from '../account/options';
import plate from '../assets/bar/plate.webp';
import bands from '../assets/places/bands.webp';
import chair from '../assets/places/chair.webp';
import gym from '../assets/places/gym.webp';
import home from '../assets/places/home.webp';
import { placeOptions } from '../data/plans';
import { sportLooks } from '../data/sportLooks';
import { t } from '../i18n';
import { parseHeight, parseWeight, type BodyText } from '../lib/body';
import { todayIso } from '../lib/date';
import type { TapeScale } from '../lib/tape';
import { daysAdvice, daysProblem } from '../lib/trainingDays';
import { formatNumber } from '../lib/text';
import { Choice, sexOptions } from './Choice';
import { DateField } from './DateField';
import { DayChoice } from './DayChoice';
import { Field } from './FormParts';
import { HeightTape, Nudge } from './HeightTape';
import { MinutesDial } from './MinutesDial';
import { HealthFields, TrainedLately, chosenDays, questionsFor, toggleDay, type HealthDraft } from './ProfileFields';
import { Tape } from './Tape';

/*
 * The questions for a new member, one topic at a time. Each topic has one large thing to touch.
 * "Profili im" opens the same ones to change an answer.
 */

interface Props<T> {
  value: T;
  onChange: (changes: Partial<T>) => void;
}

type You = Pick<ProfileAnswers, 'first_name'> & { sex: ProfileAnswers['sex'] | null };

/** The age from the first page, and the two years it can mean. */
export interface AgeGuess {
  age: number;
  year: string;
  other: string;
}

export function YouStep({ value, onChange, birthYear, onBirthYear, guess }: Props<You> & { birthYear: string; onBirthYear: (year: string) => void; guess: AgeGuess | null }) {
  const [typing, setTyping] = useState(!guess || ![guess.year, guess.other].includes(birthYear));
  const hint = guess ? t('Nga mosha që zgjodhe, {age} vjeç.', { age: guess.age }) : undefined;
  return (
    <>
      <h1 className="visually-hidden">{t('Rreth teje')}</h1>
      <div className="big-name"><Field label={t('Si të quajnë?')} autoComplete="given-name" required maxLength={60} pattern=".*\S.*" value={value.first_name} onChange={(e) => onChange({ first_name: e.target.value })} /></div>
      <div className="big-pair"><Choice label={t('Gjinia')} options={sexOptions} value={value.sex} onChange={(sex) => onChange({ sex })} /></div>
      {guess && !typing
        ? (
          <div className="years">
            <Choice
              label={t('Viti i lindjes')} value={birthYear}
              options={[...[guess.year, guess.other].sort().map((year) => ({ value: year, label: year })), { value: '', label: t('Tjetër') }]}
              onChange={(year) => { onBirthYear(year); if (!year) setTyping(true); }}
            />
            <p className="muted">{hint}</p>
          </div>
        )
        : <Field label={t('Viti i lindjes')} inputMode="numeric" autoComplete="bday-year" required maxLength={4} autoFocus={guess !== null && !birthYear} value={birthYear} onChange={(e) => onBirthYear(e.target.value)} />}
    </>
  );
}

// The limits are those of lib/body.ts. The tapes start at an ordinary number, but nothing counts before it is touched.
const HEIGHT: TapeScale = { step: 1, min: 100, max: 250, long: 10, start: 168 };
const WEIGHT: TapeScale = { step: 1, min: 30, max: 350, long: 5, start: 70 };

export function BodyStep({ text, onText }: { text: BodyText; onText: (text: BodyText) => void }) {
  const weight = parseWeight(text.weight);
  const nudge = (way: number) => onText({ ...text, weight: formatNumber(Math.min(WEIGHT.max, Math.max(WEIGHT.min, weight === null ? WEIGHT.start : weight + way))) });
  return (
    <>
      <h1 className="visually-hidden">{t('Rreth teje')}</h1>
      <HeightTape scale={HEIGHT} text={text.height} value={parseHeight(text.height)} onChange={(height) => onText({ ...text, height })} />
      <div className="weigh">
        <p aria-hidden="true">{t('Pesha (kg)')}</p>
        <Tape scale={WEIGHT} text={text.weight} value={weight} unit="kg" label={t('Pesha (kg)')} format={formatNumber} inputMode="decimal" onChange={(next) => onText({ ...text, weight: next })} />
        <Nudge onPress={nudge} />
      </div>
      <p className="muted" id="body-hint">{t('Mund t\'i lësh bosh. Ndihmojnë për këshillën e ecjes dhe kardios në programin tënd.')}</p>
    </>
  );
}

/** The way from today to the goal, on a field of 390 by 170, and the same small, on 34 by 26. */
export const goalLines: Record<Goal, { way: string; end: number; small: string }> = {
  fitness: { way: 'M20 92C60 92 62 64 92 64S124 100 154 96 190 62 220 66 262 92 290 80 340 66 356 66', end: 66, small: 'M3 14c4-9 7-9 11-1s7 8 11-1 5-4 6-3' },
  weight: { way: 'M20 40C90 44 110 74 180 84S290 112 356 116', end: 116, small: 'M3 5c9 1 12 9 28 16' },
  strength: { way: 'M20 122H76V104H132V86H188V68H244V50H300V32H356', end: 32, small: 'M3 22h7v-6h7v-6h7V4h7' },
  swim: { way: 'M20 110C70 110 80 82 120 82S170 98 210 78 262 50 300 54 340 38 356 36', end: 36, small: 'M3 20c4-6 7-6 10-2s6 3 9-5 5-6 9-6' },
  muscle: { way: 'M20 122C140 120 190 108 244 78S320 34 356 30', end: 30, small: 'M3 22C16 21 22 15 31 4' },
};

export function GoalStep({ value, onChange }: Props<Pick<ProfileAnswers, 'goal' | 'target_date'>>) {
  const { way, end } = goalLines[value.goal];
  return (
    <>
      <h1>{t('Çfarë dëshiron më shumë?')}</h1>
      <svg className="goal-line" key={value.goal} viewBox="0 0 390 170" preserveAspectRatio="none" aria-hidden="true">
        <path className="goal-line__area" d={`${way}V170H20Z`} />
        <path className="goal-line__way" d={way} pathLength="100" />
        <path className="goal-line__end" d={`M356 ${end}V170`} />
      </svg>
      <DateField label={t('Deri kur? (nëse ke një datë)')} min={todayIso()} value={value.target_date} onChange={(target_date) => onChange({ target_date })} />
      <div className="choice choice--rows" role="group" aria-label={t('Çfarë dëshiron më shumë?')}>
        {goals.map((goal) => (
          <button key={goal.value} type="button" aria-pressed={goal.value === value.goal} onClick={() => onChange({ goal: goal.value })}>
            <svg viewBox="0 0 34 26" aria-hidden="true"><path d={goalLines[goal.value].small} /></svg>{goal.label}
          </button>
        ))}
      </div>
    </>
  );
}

/** More experience, more plates. The point follows a finger that slides over the plates or the line, and a tap on a level works too. */
export function ExperienceStep({ value, onChange }: Props<Pick<ProfileAnswers, 'level' | 'trained_lately'>>) {
  const chosen = levels.findIndex((level) => level.value === value.level);
  const start = useRef<number | null>(null);
  // Where the finger is on the line, from 0 for the first level. Null while nobody slides.
  const [at, setAt] = useState<number | null>(null);

  const slide = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current === null) return;
    // A tap that shakes a little is still a tap.
    if (at === null && Math.abs(e.clientX - start.current) < 6) return;
    if (at === null) e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const next = Math.min(levels.length - 1, Math.max(0, ((e.clientX - box.left) / box.width) * levels.length - 0.5));
    setAt(next);
    const { value: level } = levels[Math.round(next)];
    if (level !== value.level) onChange({ level });
  };
  const stop = () => {
    start.current = null;
    setAt(null);
  };

  return (
    <>
      <h1>{t('Sa përvojë ke?')}</h1>
      <div
        className="level" data-sliding={at !== null} style={{ '--at': at ?? chosen } as CSSProperties}
        onPointerDown={(e) => { if (e.isPrimary && e.button === 0) start.current = e.clientX; }}
        onPointerMove={slide} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}
      >
        <div className="level-plates" aria-hidden="true">
          {levels.map((level, i) => <img key={level.value} src={plate} alt="" draggable={false} width="304" height="384" data-shown={i <= chosen} style={{ left: `${50 + (i - chosen / 2) * 17}%`, zIndex: levels.length - i }} />)}
        </div>
        <div className="stops"><Choice label={t('Sa përvojë ke?')} hideLabel options={levels} value={value.level} onChange={(level) => onChange({ level })} /></div>
      </div>
      <TrainedLately value={value} onChange={onChange} />
    </>
  );
}

export const placePictures: Partial<Record<ProfileAnswers['place'], string>> = { home, gym };
const equipmentPictures = { chair, bands, dumbbells: sportLooks.fitness.alone };

const Tick = () => <i className="check-dot"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" /></svg></i>;

export function PlaceStep({ value, onChange }: Props<Pick<ProfileAnswers, 'place' | 'equipment'>>) {
  const { place, equipment } = value;
  return (
    <>
      <h1>{t('Ku stërvitesh?')}</h1>
      <div className="places" role="group" aria-label={t('Ku stërvitesh?')}>
        {placeOptions.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === place} onClick={() => onChange({ place: o.value })}>
            <img src={placePictures[o.value]} alt="" width="780" height="483" /><span>{o.label}<Tick /></span>
          </button>
        ))}
      </div>
      {place === 'home' && (
        <div className="kit" role="group" aria-label={`${t('Çfarë ke në shtëpi?')} ${t('Nëse nuk ke asgjë, lëre bosh.')}`}>
          <p aria-hidden="true">{t('Çfarë ke në shtëpi?')} <small>{t('Nëse nuk ke asgjë, lëre bosh.')}</small></p>
          <div>
            {equipmentOptions.map((o) => {
              const has = equipment.includes(o.value);
              return (
                <button key={o.value} type="button" aria-pressed={has} onClick={() => onChange({ equipment: has ? equipment.filter((e) => e !== o.value) : [...equipment, o.value] })}>
                  <img src={equipmentPictures[o.value]} alt="" data-own={o.value === 'chair'} />{o.label}<Tick />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

export function WeekStep({ sport, split, value, onChange }: Props<Pick<ProfileAnswers, 'days_per_week' | 'training_days' | 'minutes'>> & { sport: Sport | null; split?: Profile['split'] }) {
  const [refused, setRefused] = useState(false);
  const days = chosenDays(value);
  const press = (day: number) => {
    const next = toggleDay(value, day, sport);
    setRefused(!next);
    if (next) onChange(next);
  };
  return (
    <>
      <h1>{t('Cilat ditë ke?')}</h1>
      <DayChoice label={t('Cilat ditë ke?')} days={days} onPress={press} />
      {/* A message takes the place of the count, so nothing below moves. */}
      <p className="week-says" role="status">
        {(refused ? daysProblem(sport, []) : daysProblem(sport, days)) ?? daysAdvice(sport, days, split) ?? t('{days} ditë stërvitje, {rest} pushim', { days: days.length, rest: 7 - days.length })}
      </p>
      <MinutesDial value={value.minutes} onChange={(minutes) => onChange({ minutes })} />
    </>
  );
}

/** Calm and plain on purpose: a list, without pictures. */
export function HealthStep({ sex, value, onChange, children }: Props<HealthDraft> & { sex: ProfileAnswers['sex'] | null; children?: ReactNode }) {
  const asked = questionsFor(sex);
  const answered = asked.filter((q) => value.answers[q.key] !== undefined).length;
  return (
    <>
      <div className="health-top">
        <h1>{t('Shëndeti yt')}</h1>
        <svg viewBox="0 0 58 58" role="img" aria-label={`${answered} / ${asked.length}`}>
          <circle cx="29" cy="29" r="25" /><circle cx="29" cy="29" r="25" pathLength={healthQuestions.length} strokeDasharray={`${(answered / asked.length) * healthQuestions.length} ${healthQuestions.length + 1}`} />
          <text x="29" y="30">{answered}/{asked.length}</text>
        </svg>
      </div>
      {children}
      <HealthFields sex={sex} value={value} onChange={onChange} />
    </>
  );
}
