import { equipmentOptions } from '../account/options';
import { t } from '../i18n';
import type { InBothLanguages } from '../i18n/content';
import { exercises, type Exercise, type ExerciseGroup, type ExerciseId } from './exercises';
import { programExercises, type ProgramExercise, type ProgramExerciseId } from './fitnessProgram';
import { programIdOf } from './logging';
import { moreExercises, type MoreExercise } from './moreExercises';
import type { Muscle } from './muscles';
import { SHOW_SWIMMING } from './swimming';

/** One exercise of the public library: everything in the program, what only other sports use, and more exercises with a figure. */
export interface LibraryExercise {
  id: string;
  slug: string;
  /** The last part of its address in the other language. */
  otherSlug: string;
  name: string;
  /** The Albanian name, also while the site is in English. */
  albanian: string;
  /** The Albanian name in the code, which a changed name is saved under. */
  original: string;
  english: string;
  equipment: string;
  main: Muscle[];
  helping: Muscle[];
  group: ExerciseGroup;
}

const groupOf: Partial<Record<Muscle, ExerciseGroup>> = {
  quadriceps: 'legs', gluteal: 'legs', hamstring: 'legs', calves: 'legs', chest: 'push', deltoids: 'push', triceps: 'push', 'upper-back': 'pull', biceps: 'pull',
};

function equipmentText(needs: ProgramExercise['needs']): string {
  if (!needs) return t('Pa pajisje');
  const own = equipmentOptions.filter((o) => needs.includes(o.value)).map((o) => o.label);
  return own.join(` ${t('ose')} `) || t('Palestër');
}

const inProgram = programExercises as Record<ProgramExerciseId, ProgramExercise & InBothLanguages>;

/** The last part of the address of an exercise page. */
export const programSlug = (id: ProgramExerciseId): string => inProgram[id].slug;

const twins = new Map((Object.keys(exercises) as ExerciseId[]).map((id) => [programIdOf(id), exercises[id] as Exercise]));

const fromProgram = (Object.keys(programExercises) as ProgramExerciseId[]).map((id): LibraryExercise => {
  const { name, english, albanian, original, slug, otherSlug, main, helping, needs } = inProgram[id];
  const twin = twins.get(id) ?? (moreExercises as Record<string, MoreExercise>)[id];
  return { id, slug, otherSlug, name, english, albanian, original, main, helping, equipment: twin?.equipment ?? equipmentText(needs), group: twin?.group ?? groupOf[main[0]] ?? 'core' };
});

const others = (Object.keys(exercises) as ExerciseId[]).filter((id) => !programIdOf(id)).map((id): LibraryExercise => ({ id, ...exercises[id] }));

const more = (Object.entries(moreExercises) as [string, MoreExercise & InBothLanguages][]).filter(([id]) => !(id in programExercises)).map(([id, exercise]): LibraryExercise => ({ id, ...exercise }));

export const library: LibraryExercise[] = [...fromProgram, ...others, ...more].filter((e) => SHOW_SWIMMING || e.group !== 'swim');
