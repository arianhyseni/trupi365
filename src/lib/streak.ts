import { addDays, weekdayOf } from './date';

export const weekStart = (date: string) => addDays(date, -weekdayOf(date));

/** Counts days with a workout, so two workouts on one day count once. */
export function trainedDays(dates: string[], monday: string): number {
  const sunday = addDays(monday, 6);
  return new Set(dates.filter((d) => d >= monday && d <= sunday)).size;
}

/** Weeks in a row with every planned training day done. This week counts once it is complete, and never breaks the row before that. */
export function weekStreak(dates: string[], daysPerWeek: number, today: string): number {
  let monday = weekStart(today);
  let weeks = trainedDays(dates, monday) >= daysPerWeek ? 1 : 0;
  for (;;) {
    monday = addDays(monday, -7);
    if (trainedDays(dates, monday) < daysPerWeek) return weeks;
    weeks++;
  }
}
