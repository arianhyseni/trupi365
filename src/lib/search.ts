import type { ExerciseGroup } from '../data/exercises';
import type { LibraryExercise } from '../data/library';
import { muscleNames, type Muscle } from '../data/muscles';
import { plain } from './text';

export const muscleList = (muscles: Muscle[]) => muscles.map((m) => muscleNames[m]).join(', ');

export function searchExercises(list: LibraryExercise[], query: string, group: ExerciseGroup | 'all'): LibraryExercise[] {
  const wanted = plain(query.trim());
  return list.filter(
    (e) =>
      (group === 'all' || e.group === group) &&
      plain([e.name, e.english, muscleList(e.main), muscleList(e.helping), e.equipment].join(' ')).includes(wanted),
  );
}

/** The exercises that train a muscle, and those where it only helps. */
export const exercisesFor = (list: LibraryExercise[], muscle: Muscle) => ({
  main: list.filter((e) => e.main.includes(muscle)),
  helping: list.filter((e) => e.helping.includes(muscle) && !e.main.includes(muscle)),
});
