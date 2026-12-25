import type { InBothLanguages } from '../i18n/content';
import { soreAreas, equipmentOptions, type Level, type SoreArea } from '../account/options';
import { added, notAfterBirth, notForSeniors, programExercises, type Load, type ProgramExercise, type ProgramExerciseId, type Range } from '../data/fitnessProgram';
import { moreExercises, type MoreExercise } from '../data/moreExercises';
import { fitsRule, programRules } from '../data/programRules';

export interface RuleChange {
  /** A name from data/programRules.ts, such as "rest.strength". */
  rule: string;
  value: number | Range;
}

/** One more exercise for the programs. Members get it now and then instead of the exercises in `beside`. */
export interface ExerciseChange {
  /** The id in data/moreExercises.ts, or of an exercise that some programs already have. */
  exercise: string;
  beside: string[];
  // The rest is only for exercises that no program has yet.
  load?: Load;
  needs?: string[];
  avoid?: SoreArea[];
  from?: Exclude<Level, 'beginner'>;
  perSide?: boolean;
  barbell?: boolean;
}

export interface SavedChange {
  change: RuleChange | ExerciseChange;
  /** False for an exercise that was approved once and taken back. Members may still have results with it. */
  active: boolean;
}

const known = programExercises as Record<string, ProgramExercise>;
const inCode = new Set(Object.keys(programExercises));
const original = new Map(Object.entries(programRules).map(([id, rule]) => [id, rule.read()]));
const loads: Load[] = ['weight', 'body', 'light', 'hold'];
const places = ['gym', 'home', ...equipmentOptions.map((o) => o.value as string)];
const areas = soreAreas.map((a) => a.value as string);

/** Why this change can't be used, or null when it is fine. The programs skip a change with a problem, and the panel doesn't offer to approve it. */
export function problemOf(change: RuleChange | ExerciseChange): 'rule' | 'exercise' | null {
  if ('rule' in change) {
    return Object.hasOwn(programRules, change.rule) && fitsRule(programRules[change.rule], change.value) ? null : 'rule';
  }
  const { exercise, beside, load, needs, avoid, from } = change;
  if (!Array.isArray(beside) || beside.length === 0 || !beside.every((id) => inCode.has(id) && id !== exercise)) return 'exercise';
  if (inCode.has(exercise)) return null;
  // A new exercise has to say which pain rules it out, also when that is none.
  const described = Object.hasOwn(moreExercises, exercise) && load !== undefined && loads.includes(load)
    && Array.isArray(avoid) && avoid.every((a) => areas.includes(a))
    && (needs === undefined || (Array.isArray(needs) && needs.length > 0 && needs.every((n) => places.includes(n))))
    && (from === undefined || from === 'middle' || from === 'advanced');
  return described ? null : 'exercise';
}

/** Starts from the rules in the code and puts the approved changes on top. The last yes wins. */
export function applyChanges(saved: SavedChange[]) {
  for (const [id, value] of original) programRules[id].write(value);
  for (const id of Object.keys(added)) delete added[id as ProgramExerciseId];
  for (const { change, active } of saved) {
    if (problemOf(change)) continue;
    if ('rule' in change) {
      if (active) programRules[change.rule].write(change.value);
      continue;
    }
    const id = change.exercise as ProgramExerciseId;
    if (!inCode.has(id)) describe(change);
    if (!active) continue;
    for (const other of change.beside as ProgramExerciseId[]) {
      const list = (added[other] ??= []);
      if (!list.includes(id)) list.push(id);
    }
  }
}

function describe({ exercise, load, needs, avoid, from, perSide, barbell }: ExerciseChange) {
  const { name, english, albanian, original, slug, otherSlug, main, helping } = (moreExercises as Record<string, MoreExercise & InBothLanguages>)[exercise];
  known[exercise] = { name, english, albanian, original, slug, otherSlug, main, helping, load: load!, needs: needs as ProgramExercise['needs'], avoid: avoid!, from, perSide, barbell };
  // Nobody has checked it for these members, so they don't get it until the code says so.
  for (const list of [notAfterBirth, notForSeniors]) if (!list.includes(exercise as ProgramExerciseId)) list.push(exercise as ProgramExerciseId);
}
