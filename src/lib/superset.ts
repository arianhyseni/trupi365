interface Member {
  id: string;
  /** Exercises with the same number are done in turns. */
  superset?: number;
}

/** The other exercises of the same superset. */
export const partnersOf = <E extends Member>(exercises: E[], { id, superset }: Member): E[] =>
  exercises.filter((e) => superset !== undefined && e.superset === superset && e.id !== id);

function without<E extends Member>(exercise: E): E {
  const { superset: _, ...rest } = exercise;
  return rest as E;
}

/** One exercise alone is no superset. */
export const withoutLonely = <E extends Member>(exercises: E[]): E[] =>
  exercises.map((e) => (e.superset !== undefined && !partnersOf(exercises, e).length ? without(e) : e));

/** Puts another exercise in the superset of this one, or takes it out again. */
export function toggleSuperset<E extends Member>(exercises: E[], id: string, otherId: string): E[] {
  const [own, other] = [id, otherId].map((one) => exercises.find((e) => e.id === one)!);
  if (partnersOf(exercises, own).includes(other)) return withoutLonely(exercises.map((e) => (e === other ? without(e) : e)));
  const superset = own.superset ?? other.superset ?? 1 + Math.max(0, ...exercises.map((e) => e.superset ?? 0));
  const joins = [own, other, ...partnersOf(exercises, other)];
  return exercises.map((e) => (joins.includes(e) ? { ...e, superset } : e));
}
