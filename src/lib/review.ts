import type { Level, SavedHealth } from '../account/options';
import { bigMuscles, type Load } from '../data/fitnessProgram';
import { cardioMinutes, isCardio } from '../data/ownExtras';
import { trackedMuscles, type Muscle, type TrackedMuscle } from '../data/muscles';
import { weekdays } from '../data/plans';
import type { SplitId } from '../data/splits';
import { lang, t } from '../i18n';
import { MOST_OWN_EXERCISES, isFast, loadOf, mayAdd, meantFor, minutesOf, missingEquipment, muscleWork, ownAmount, ownLibrary, ownMinutes, suggestedDose, withMinutes, type OwnDay, type OwnExercise } from './ownProgram';
import type { Stage } from './program';
import { formatNumber } from './text';
import { LOW_SETS, setsPerMuscle } from './volume';

// The trainer said yes to building with these numbers on 27 December 2026 and can still change them.
// The readable version is https://claude.ai/artifact/VnJanaWxrL9QASgGqeeo6y, and it has to say the same.

export type Severity = 'high' | 'middle' | 'low';

/** The six checks, one for each part of the hexagon, clockwise from the top. */
export const checks = {
  sets: t('Seritë'),
  balance: t('Ekuilibri'),
  recovery: t('Rikuperimi'),
  level: t('Niveli'),
  dose: t('Përsëritjet dhe pushimi'),
  time: t('Koha dhe rendi'),
};
export type Check = keyof typeof checks;

export interface Remark {
  id: string;
  severity: Severity;
  check: Check;
  title: string;
  why: string;
  /** Where it is, to mark it in the list. */
  day?: number;
  exercises?: string[];
  /** The one exercise that the title names. */
  subject?: string;
  /** What the button says, and the program after pressing it. */
  fix: { label: string; days: OwnDay[] };
}

/** Sets of one muscle in a week. */
const weekLimits = { careful: { low: 12, high: 20 }, other: { low: 20, high: 30 } };
/** Sets of one muscle in one workout. More than the first adds little. */
const DAY_SETS = { middle: 11, high: 16 };
/** On the days of a split with a muscle only once a week, there is room for a little more. */
const ONCE_DAY_SETS = 14;
/** This many sets two days in a row leave a big muscle no time to recover. */
const HARD_DAY = 6;
/** The glutes work in almost every leg exercise, so they may get half as much again. Without it, the site's own programs get warnings. */
const GLUTES = 1.5;
const limitOf = (muscle: Muscle, sets: number) => (muscle === 'gluteal' ? sets * GLUTES : sets);
const MOST_CAREFUL_DAYS = 4;
const HEAVY_REPS = 6;
const HEAVY_REST = 90;
/** Repetitions between the member's range and the suggested one. */
const FAR_REPS = 4;
const LONG = { middle: 90, high: 120 };
/** Exercises that one button adds for a muscle. */
const MOST_ADDED = 4;
/** Over the chosen minutes by this much. */
const OVER_TIME = 4 / 3;
/** Splits the trainer approved with some muscles only once a week. */
const onceAWeek: (SplitId | null)[] = ['pushPullLegs', 'fourParts', 'mainLift', 'oneMuscle'];
const byId = new Map(ownLibrary.map((e) => [e.id, e]));
const infoOf = (id: string) => byId.get(id)!;
/** With the English name too, for those who know the exercise by that one. */
function bothNames(id: string): string {
  const { name, english } = infoOf(id);
  return lang === 'sq' && !name.includes('(') && name !== english ? `${name} (${english})` : name;
}
const levelOrder: Level[] = ['beginner', 'middle', 'advanced'];

const setsOf = (exercises: OwnExercise[]) => setsPerMuscle(exercises.map(muscleWork));
/** Cardio works muscles too, but never counts as sets. */
const worksMainly = ({ id }: OwnExercise, muscle: Muscle) => !isCardio(id) && infoOf(id).main.includes(muscle);
const setsIn = (exercises: OwnExercise[], muscle: Muscle) => setsOf(exercises)[muscle] ?? 0;
const mainSets = (exercises: OwnExercise[], muscle: Muscle) => exercises.reduce((sum, e) => sum + (worksMainly(e, muscle) ? e.sets : 0), 0);
const allOf = (days: OwnDay[]) => days.flatMap((d) => d.exercises);
const nameOf = (muscle: TrackedMuscle) => trackedMuscles[muscle];
/** A weekday in the middle of a sentence: only English keeps the capital. */
const dayInside = (day: number) => (lang === 'sq' ? weekdays[day].toLowerCase() : weekdays[day]);
const listOf = (muscles: TrackedMuscle[]) => muscles.map((m) => nameOf(m).toLowerCase()).join(', ');
/** Every lift from the floor works the lower back, so it is not asked for by name. */
const wanted = (Object.keys(trackedMuscles) as TrackedMuscle[]).filter((m): m is Exclude<TrackedMuscle, 'lower-back'> => m !== 'lower-back');
const big = wanted.filter((m) => bigMuscles.includes(m));

const change = (days: OwnDay[], day: number, exercises: OwnExercise[]) =>
  days.map((d) => (d.day === day ? { ...d, exercises } : d)).filter((d) => d.exercises.length);

/** Exercises for this muscle that suit the member's health, level and equipment, the heaviest first. */
function choicesFor(muscle: Muscle, stage: Stage, health: SavedHealth | null): string[] {
  const order: Load[] = ['weight', 'body', 'light', 'hold'];
  return ownLibrary
    .filter((e) => e.main.includes(muscle) && !isFast(e.id) && !isCardio(e.id) && mayAdd(e.id, stage, health) && !missingEquipment(e.id, stage) && !meantFor(e.id, stage))
    .sort((a, b) => Number(b.main[0] === muscle) - Number(a.main[0] === muscle) || order.indexOf(loadOf(a.id)) - order.indexOf(loadOf(b.id)))
    .map((e) => e.id);
}

/** Puts one more exercise for this muscle where there is most room. */
function addFor(days: OwnDay[], muscle: TrackedMuscle, stage: Stage, health: SavedHealth | null, avoidDays: number[] = []) {
  const used = new Set(allOf(days).map((e) => e.id));
  const choices = choicesFor(muscle, stage, health);
  const free = days
    .filter((d) => !avoidDays.includes(d.day) && d.exercises.length < MOST_OWN_EXERCISES)
    .sort((a, b) => ownMinutes(a.exercises) - ownMinutes(b.exercises));
  for (const day of free) {
    const id = choices.find((c) => !used.has(c)) ?? choices.find((c) => !day.exercises.some((e) => e.id === c));
    if (!id) continue;
    const dose = suggestedDose(id, stage);
    const exercises = inOrder([...day.exercises, dose]);
    return { name: bothNames(id), day, fits: ownMinutes(exercises) <= mostMinutes(stage), days: change(days, day.day, exercises) };
  }
  return null;
}

const mostMinutes = ({ minutes }: Stage) => minutes * OVER_TIME;

/** Fast lifts, then heavy ones, then small muscles and holds, then cardio unless it is the warm-up. Exercises of one kind keep their order. */
function inOrder(exercises: OwnExercise[]): OwnExercise[] {
  const rank = (id: string) => (isCardio(id) ? (id === exercises[0].id ? -1 : 4) : isFast(id) ? 0 : { weight: 1, body: 1, light: 2, hold: 3 }[loadOf(id)]);
  return [...exercises].sort((a, b) => rank(a.id) - rank(b.id));
}

/** One set less, from the exercise with the most sets that works this muscle, until there are few enough. */
function trim(exercises: OwnExercise[], muscle: Muscle, most: number): OwnExercise[] {
  let next = exercises;
  while (setsIn(next, muscle) > most) {
    const works = next.filter((e) => worksMainly(e, muscle));
    const from = works.length ? works : next.filter((e) => !isCardio(e.id) && infoOf(e.id).helping.includes(muscle));
    const longest = from.reduce((a, b) => (b.sets >= a.sets ? b : a));
    next = longest.sets > 1 ? next.map((e) => (e === longest ? { ...e, sets: e.sets - 1 } : e)) : next.filter((e) => e !== longest);
  }
  return next;
}

/** Fewer minutes of cardio, then fewer sets, then fewer exercises, but a big muscle never loses its only one. */
function shorten(days: OwnDay[], day: OwnDay, most: number): OwnDay[] | null {
  let next = day.exercises;
  while (ownMinutes(next) > most) {
    const cardio = next.find((e) => isCardio(e.id) && minutesOf(e) > cardioMinutes.suggested);
    if (cardio) {
      next = next.map((e) => (e === cardio ? withMinutes(e, minutesOf(e) - 1) : e));
      continue;
    }
    const longest = next.reduce((a, b) => (b.sets >= a.sets ? b : a));
    if (longest.sets > 2) {
      next = next.map((e) => (e === longest ? { ...e, sets: e.sets - 1 } : e));
      continue;
    }
    const others = allOf(days.filter((d) => d !== day));
    const spare = [...next].reverse().find((e) => next.length > 1 && (isCardio(e.id) || infoOf(e.id).main.every((m) => !bigMuscles.includes(m) || [...others, ...next].some((o) => o !== e && worksMainly(o, m)))));
    if (!spare) return null;
    next = next.filter((e) => e !== spare);
  }
  return change(days, day.day, next);
}

/** Big muscles that work hard on two days in a row. Sunday is followed by Monday. */
const clashes = (days: OwnDay[]) => clashesOf(days.map((d) => ({ day: d.day, sets: setsOf(d.exercises) })));

function clashesOf(sets: { day: number; sets: ReturnType<typeof setsOf> }[]) {
  return sets.flatMap((first) => {
    const second = sets.find((d) => d.day === (first.day + 1) % 7 && d !== first);
    const muscles = second ? big.filter((m) => (first.sets[m] ?? 0) >= limitOf(m, HARD_DAY) && (second.sets[m] ?? 0) >= limitOf(m, HARD_DAY)) : [];
    return muscles.length ? [{ first: first.day, second: second!.day, muscles }] : [];
  });
}

/** The same workouts on other weekdays, when that gives the muscles more rest. Moves as few as possible. */
function spread(days: OwnDay[]): OwnDay[] | null {
  let best = days;
  let fewest = clashes(days).length;
  let moves = 0;
  const sets = days.map((d) => setsOf(d.exercises));
  const tryAll = (at: number, taken: OwnDay[]) => {
    if (at === days.length) {
      const count = clashesOf(taken.map(({ day }, i) => ({ day, sets: sets[i] }))).length;
      const moved = taken.filter((d, i) => d.day !== days[i].day).length;
      if (count < fewest || (count === fewest && best !== days && moved < moves)) [best, fewest, moves] = [taken, count, moved];
      return;
    }
    for (let day = 0; day < 7; day++) if (!taken.some((d) => d.day === day)) tryAll(at + 1, [...taken, { ...days[at], day }]);
  };
  tryAll(0, []);
  return best === days ? null : [...best].sort((a, b) => a.day - b.day);
}

/** Everything worth telling about a program, the most serious first. Empty when there is nothing, which is the A. */
export function reviewOwn(days: OwnDay[], stage: Stage, health: SavedHealth | null, split: SplitId | null = null): Remark[] {
  const remarks = allRemarks(days, stage, health, split);
  const known = new Set(remarks.map((r) => r.id));
  // Advice that would only bring another remark in its place helps no one.
  // Only a workout that is too long is still told, unless making it shorter brings something worse.
  return remarks.filter((r) => r.severity !== 'low' || allRemarks(r.fix.days, stage, health, split).every((next) => known.has(next.id) || (r.id.startsWith('long') && next.severity === 'low')));
}

function allRemarks(days: OwnDay[], stage: Stage, health: SavedHealth | null, split: SplitId | null): Remark[] {
  const remarks: Remark[] = [];
  const say = (remark: Remark) => { remarks.push(remark); };
  const all = allOf(days);
  if (!all.length) return [];
  const careful = stage.level === 'beginner' || stage.senior;

  // Level and health
  for (const { day, exercises } of days) for (const e of exercises) {
    const { name, main } = infoOf(e.id);
    const allowed = mayAdd(e.id, stage, health);
    const from = meantFor(e.id, stage);
    if (allowed && !from) continue;
    const used = new Set(exercises.map((x) => x.id));
    const choices = isCardio(e.id)
      ? ownLibrary.map((x) => x.id).filter((id) => isCardio(id) && mayAdd(id, stage, health) && !missingEquipment(id, stage) && !meantFor(id, stage))
      : main.flatMap((m) => choicesFor(m, stage, health));
    const other = choices.find((id) => !used.has(id));
    const next = other ? exercises.map((x) => (x === e ? { ...suggestedDose(other, stage), sets: x.sets, ...(isCardio(other) && { amount: x.amount }) } : x)) : exercises.filter((x) => x !== e);
    const instead = other ? t('Në vend të tij: {exercise}.', { exercise: bothNames(other) }) : '';
    const far = from !== null && levelOrder.indexOf(from) - levelOrder.indexOf(stage.level) > 1;
    say({
      id: `level-${day}-${e.id}`, check: 'level', day, exercises: [e.id], subject: e.id, severity: !allowed || far ? 'high' : 'middle',
      title: !allowed ? t('{exercise} nuk të përshtatet', { exercise: name }) : from === 'advanced' ? t('{exercise} është për të avancuar', { exercise: name }) : t('{exercise} është për nivelin mesatar', { exercise: name }),
      why: `${!allowed ? t('Nuk i përshtatet përgjigjeve të tua për shëndetin ose moshës.') : t('Kërkon teknikë dhe forcë që fitohen hap pas hapi.')} ${instead}`.trim(),
      fix: { label: other ? t('Ndërroje') : t('Hiqe'), days: change(days, day, next) },
    });
  }

  // Sets
  const week = setsOf(all);
  const limit = careful ? weekLimits.careful : weekLimits.other;
  const crowded = new Set<Muscle>();
  const enough = onceAWeek.includes(split) ? ONCE_DAY_SETS : DAY_SETS.middle;
  for (const { day, exercises } of days) for (const m of wanted) {
    const sets = setsIn(exercises, m);
    const most = limitOf(m, enough);
    if (sets <= most) continue;
    crowded.add(m);
    say({
      id: `day-${day}-${m}`, check: 'sets', day, exercises: exercises.filter((e) => worksMainly(e, m)).map((e) => e.id), severity: sets > limitOf(m, DAY_SETS.high) ? 'high' : 'middle',
      title: t('{muscle}: {sets} seri në një ditë', { muscle: nameOf(m), sets: formatNumber(sets) }),
      why: t('{day}. Mbi {most} seri në një stërvitje shtojnë pak dhe lodhin shumë.', { day: weekdays[day], most: formatNumber(most) }),
      fix: { label: t('Hiq disa seri'), days: change(days, day, trim(exercises, m, most)) },
    });
  }
  for (const m of wanted) {
    const sets = week[m] ?? 0;
    // Too much in one day already says it.
    const [low, high] = [limitOf(m, limit.low), limitOf(m, limit.high)];
    if (sets <= (crowded.has(m) ? high : low)) continue;
    let next = days;
    while (setsIn(allOf(next), m) > low) {
      const fullest = next.reduce((a, b) => (setsIn(b.exercises, m) > setsIn(a.exercises, m) ? b : a));
      next = change(next, fullest.day, trim(fullest.exercises, m, setsIn(fullest.exercises, m) - 0.5));
    }
    say({
      id: `week-${m}`, check: 'sets', severity: sets > high ? 'high' : 'low',
      title: t('{muscle}: {sets} seri në javë', { muscle: nameOf(m), sets: formatNumber(sets) }),
      why: t('Për nivelin tënd mjaftojnë deri në {most}.', { most: low }),
      fix: { label: t('Hiq disa seri'), days: next },
    });
  }

  // Balance. A muscle that no exercise suits, because of pain or equipment, is not asked for.
  const add = (from: OwnDay[], muscle: TrackedMuscle, avoid: number[], mustFit: boolean) => {
    const added = addFor(from, muscle, stage, health, avoid);
    return added && (added.fits || !mustFit) ? added : null;
  };
  /** Adds exercises until these muscles have enough. `enough` looks at the week so far. Advice has to fit in the member's minutes. */
  const fill = (muscles: TrackedMuscle[], enough: (days: OwnDay[], muscle: TrackedMuscle) => boolean, mustFit: boolean, avoid: (days: OwnDay[], muscle: TrackedMuscle) => number[] = () => []) => {
    let next = days;
    const names = new Set<string>();
    for (const muscle of muscles) for (let i = 0; i < MOST_ADDED && !enough(next, muscle); i++) {
      const added = add(next, muscle, avoid(next, muscle), mustFit);
      if (!added) break;
      names.add(added.name);
      next = added.days;
    }
    return { text: t('Propozimi: {exercises}.', { exercises: [...names].join(', ') }), fix: { label: names.size > 1 ? t('Shtoji') : t('Shtoje'), days: next } };
  };
  const weekOf = (now: OwnDay[], m: TrackedMuscle) => setsIn(allOf(now), m);

  const none = big.filter((m) => !week[m] && add(days, m, [], false));
  if (none.length) {
    const { text, fix } = fill(none, (now, m) => weekOf(now, m) > 0, false);
    say({ id: 'none', check: 'balance', severity: 'middle', title: t('Asnjë ushtrim për: {muscles}', { muscles: listOf(none) }), why: `${t('Muskujt e mëdhenj duhen çdo javë.')} ${text}`, fix });
  }
  const pushSets = (now: OwnDay[]) => allOf(now).reduce((sum, e) => {
    const { main } = infoOf(e.id);
    const pushes = main.includes('chest') || (main.includes('deltoids') && ['weight', 'body'].includes(loadOf(e.id)));
    return sum + (pushes ? e.sets : 0);
  }, 0);
  const pullSets = (now: OwnDay[]) => mainSets(allOf(now), 'upper-back');
  const evenly = (now: OwnDay[]) => pushSets(now) < HARD_DAY || pushSets(now) <= 2 * pullSets(now);
  if (!none.includes('upper-back') && !evenly(days) && add(days, 'upper-back', [], false)) {
    const { text, fix } = fill(['upper-back'], evenly, false);
    say({ id: 'push', check: 'balance', severity: 'middle', title: t('{push} seri shtytje, vetëm {pull} tërheqje', { push: pushSets(days), pull: pullSets(days) }), why: `${t('Supet kërkojnë të dyja.')} ${text}`, fix });
  }
  // Advice only while there is room for it in the member's minutes.
  const little = wanted.filter((m) => !none.includes(m) && (week[m] ?? 0) < LOW_SETS && add(days, m, [], true));
  if (little.length) {
    const { text, fix } = fill(little, (now, m) => weekOf(now, m) >= LOW_SETS, true);
    say({ id: 'little', check: 'balance', severity: 'low', title: t('Pak punë për: {muscles}', { muscles: listOf(little) }), why: `${t('Më pak se {sets} seri në javë.', { sets: LOW_SETS })} ${text}`, fix });
  }
  const daysWith = (now: OwnDay[], m: Muscle) => now.filter((d) => setsIn(d.exercises, m) >= 1).map((d) => d.day);
  const once = onceAWeek.includes(split) ? [] : big.filter((m) => !none.includes(m) && !little.includes(m) && daysWith(days, m).length === 1 && add(days, m, daysWith(days, m), true));
  if (once.length) {
    const { text, fix } = fill(once, (now, m) => daysWith(now, m).length > 1, true, daysWith);
    say({ id: 'once', check: 'balance', severity: 'low', title: t('Vetëm një herë në javë: {muscles}', { muscles: listOf(once) }), why: `${t('Dy herë në javë është më mirë.')} ${text}`, fix });
  }

  // Recovery
  const mostDays = careful ? MOST_CAREFUL_DAYS : 6;
  if (days.length > mostDays) {
    const shortest = days.reduce((a, b) => (ownMinutes(b.exercises) < ownMinutes(a.exercises) ? b : a));
    say({
      id: 'days', check: 'recovery', severity: days.length === 7 ? 'high' : 'middle',
      title: days.length === 7 ? t('Asnjë ditë pushimi') : t('{days} ditë stërvitje në javë', { days: days.length }),
      why: `${t('Muskujt forcohen kur pushon.')} ${careful ? t('Për ty mjaftojnë {most} ditë.', { most: mostDays }) : ''}`.trim(),
      fix: { label: t('Hiqe: {day}', { day: dayInside(shortest.day) }), days: days.filter((d) => d !== shortest) },
    });
  } else {
    const [clash] = clashes(days);
    if (clash) {
      const spreadOut = spread(days);
      const second = days.find((d) => d.day === clash.second)!;
      say({
        id: 'clash', check: 'recovery', severity: 'middle', day: clash.second,
        title: t('Dy ditë radhazi: {muscles}', { muscles: listOf(clash.muscles) }),
        why: t('{first} dhe {second}. Një muskul i lodhur ka nevojë për së paku një ditë pushim.', { first: weekdays[clash.first], second: dayInside(clash.second) }),
        fix: spreadOut
          ? { label: t('Ndrysho ditët'), days: spreadOut }
          : { label: t('Hiq disa seri'), days: change(days, second.day, clash.muscles.reduce((left, m) => trim(left, m, limitOf(m, HARD_DAY) - 0.5), second.exercises)) },
      });
    }
  }

  // Repetitions and rest
  const rushed = all.filter((e) => loadOf(e.id) === 'weight' && e.amount.length === 2 && e.amount[1] <= HEAVY_REPS && e.rest < HEAVY_REST);
  const replace = (from: OwnExercise[], to: (e: OwnExercise) => OwnExercise) => days.map((d) => ({ ...d, exercises: d.exercises.map((e) => (from.includes(e) ? to(e) : e)) }));
  const nameOrCount = (exercises: OwnExercise[]) => (exercises.length === 1 ? infoOf(exercises[0].id).name : t('{count} ushtrime', { count: exercises.length }));
  const off = all.filter((e) => {
    const [low, high] = suggestedDose(e.id, stage).amount;
    return high !== undefined && e.amount.length === 2 && (e.amount[0] - high >= FAR_REPS || low - e.amount[1] >= FAR_REPS);
  });
  if (rushed.length) say({
    id: 'rushed', check: 'dose', severity: 'middle', exercises: rushed.map((e) => e.id), subject: rushed.length === 1 ? rushed[0].id : undefined,
    title: t('Pushim i shkurtër: {exercise}', { exercise: nameOrCount(rushed) }),
    why: t('Me {reps} përsëritje ose më pak, pesha është e rëndë dhe duhen së paku {rest} s pushim.', { reps: HEAVY_REPS, rest: HEAVY_REST }),
    fix: { label: t('Pusho {rest} s', { rest: 120 }), days: replace(rushed, (e) => ({ ...e, rest: 120 })) },
  });
  if (off.length) say({
    id: 'reps', check: 'dose', severity: 'low', exercises: off.map((e) => e.id), subject: off.length === 1 ? off[0].id : undefined,
    title: t('Përsëritje larg qëllimit: {exercise}', { exercise: nameOrCount(off) }),
    why: off.length === 1 ? t('Për qëllimin tënd: {amount} përsëritje.', { amount: ownAmount(suggestedDose(off[0].id, stage)) }) : t('Butoni vendos përsëritjet që i shkojnë qëllimit tënd.'),
    fix: { label: t('Përshtati'), days: replace(off, (e) => { const { amount, rest } = suggestedDose(e.id, stage); return { ...e, amount, rest }; }) },
  });

  // Time and order
  for (const d of days) {
    const minutes = ownMinutes(d.exercises);
    const severity = minutes > LONG.high ? 'high' : minutes > LONG.middle ? 'middle' : minutes > mostMinutes(stage) ? 'low' : null;
    if (severity) {
      const shorter = shorten(days, d, mostMinutes(stage)) ?? (severity === 'low' ? null : shorten(days, d, LONG.middle));
      if (shorter) say({
        id: `long-${d.day}`, check: 'time', severity, day: d.day,
        title: t('{day}: rreth {minutes} minuta', { day: weekdays[d.day], minutes }),
        why: severity === 'low' ? t('Ti zgjodhe {minutes} minuta.', { minutes: stage.minutes }) : t('Stërvitjet kaq të gjata lodhin më shumë sesa ndihmojnë. Ti zgjodhe {minutes} minuta.', { minutes: stage.minutes }),
        fix: { label: t('Shkurtoje'), days: shorter },
      });
    }
    const late = d.exercises.filter((e, i) => isFast(e.id) && d.exercises.slice(0, i).some((x) => !isFast(x.id) && !isCardio(x.id)));
    // A small exercise before the first heavy one for the same muscle. For the glutes that is a good warm-up.
    const early = d.exercises.filter((e, i) => {
      if (loadOf(e.id) !== 'light' || infoOf(e.id).main.includes('gluteal')) return false;
      const heavy = (x: OwnExercise) => loadOf(x.id) === 'weight' && [...infoOf(x.id).main, ...infoOf(x.id).helping].includes(infoOf(e.id).main[0]);
      return d.exercises.slice(i + 1).some(heavy) && !d.exercises.slice(0, i).some(heavy);
    });
    if (!late.length && !early.length) continue;
    const [first] = late.length ? late : early;
    say({
      id: `order-${d.day}`, check: 'time', severity: late.length ? 'middle' : 'low', day: d.day, exercises: [first.id], subject: first.id,
      title: late.length ? t('{exercise} duhet në fillim', { exercise: infoOf(first.id).name }) : t('{exercise} vjen para ushtrimeve të rënda', { exercise: infoOf(first.id).name }),
      why: late.length ? t('{day}. Lëvizjet e shpejta duan muskuj të freskët.', { day: weekdays[d.day] }) : t('{day}. Muskujt e vegjël lodhen dhe ushtrimi i rëndë humb forcë.', { day: weekdays[d.day] }),
      fix: { label: t('Rregullo rendin'), days: change(days, d.day, inOrder(d.exercises)) },
    });
  }

  const order: Severity[] = ['high', 'middle', 'low'];
  return remarks.sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
}

export type Verdict = 'change' | 'almost' | 'good' | 'approved';

export const verdictOf = (remarks: Remark[]): Verdict => (!remarks.length ? 'approved' : ({ high: 'change', middle: 'almost', low: 'good' } as const)[remarks[0].severity]);

/** The most serious remark of a check, or null when it is fine. */
export const severityOf = (remarks: Remark[], check: Check): Severity | null => remarks.find((r) => r.check === check)?.severity ?? null;

/** Muscles that the week trains too little so far. */
export function missingMuscles(days: OwnDay[]): Set<Muscle> {
  const week = setsOf(allOf(days));
  return new Set(days.length ? wanted.filter((m) => (week[m] ?? 0) < LOW_SETS) : []);
}
