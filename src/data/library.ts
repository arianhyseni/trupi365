import { equipmentOptions } from '../account/options';
import { plain } from '../lib/text';
import { exercises, type Exercise, type ExerciseGroup, type ExerciseId } from './exercises';
import { programExercises, type ProgramExercise, type ProgramExerciseId } from './fitnessProgram';
import { programIdOf } from './logging';
import type { Muscle } from './muscles';

/** One exercise of the public library: everything in the program, and the exercises only other sports use. */
export interface LibraryExercise {
  id: string;
  slug: string;
  name: string;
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
  if (!needs) return 'Pa pajisje';
  const own = equipmentOptions.filter((o) => needs.includes(o.value)).map((o) => o.label);
  return own.join(' ose ') || 'Palestër';
}

/** The last part of the address of an exercise page. */
export function programSlug(id: ProgramExerciseId): string {
  const { slug, name }: ProgramExercise = programExercises[id];
  return slug ?? plain(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const twins = new Map((Object.keys(exercises) as ExerciseId[]).map((id) => [programIdOf(id), exercises[id] as Exercise]));

const fromProgram = (Object.keys(programExercises) as ProgramExerciseId[]).map((id): LibraryExercise => {
  const { name, english, main, helping, needs }: ProgramExercise = programExercises[id];
  const twin = twins.get(id);
  return { id, slug: programSlug(id), name, english, main, helping, equipment: twin?.equipment ?? equipmentText(needs), group: twin?.group ?? groupOf[main[0]] ?? 'core' };
});

const others = (Object.keys(exercises) as ExerciseId[]).filter((id) => !programIdOf(id)).map((id): LibraryExercise => ({ id, ...exercises[id] }));

export const library: LibraryExercise[] = [...fromProgram, ...others];
