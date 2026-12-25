import type { BodyArea } from '../data/bodyAreas';
import type { LibraryExercise } from '../data/library';
import { muscleNames, type Muscle } from '../data/muscles';
import { plain } from './text';

export const muscleList = (muscles: Muscle[]) => muscles.map((m) => muscleNames[m]).join(', ');

export function searchExercises(list: LibraryExercise[], query: string): LibraryExercise[] {
  const wanted = plain(query.trim());
  return list.filter((e) => plain([e.name, e.english, muscleList(e.main), muscleList(e.helping), e.equipment].join(' ')).includes(wanted));
}

/** The exercises that mainly train a part of the body. Swimming has its own part and is not in the others. */
export const exercisesOfArea = (list: LibraryExercise[], { muscles }: BodyArea) =>
  list.filter((e) => (muscles.length ? e.group !== 'swim' && e.main.some((m) => muscles.includes(m)) : e.group === 'swim'));

/** The exercises that train a muscle, and those where it only helps. */
export const exercisesFor = (list: LibraryExercise[], muscle: Muscle) => ({
  main: list.filter((e) => e.main.includes(muscle)),
  helping: list.filter((e) => e.helping.includes(muscle) && !e.main.includes(muscle)),
});
