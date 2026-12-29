import { Health, type HealthDataType } from '@capgo/capacitor-health';
import { amountIn, heartByMinute, whole, type Measured, type Sample, type WatchSession } from './watch';

// Reads workouts from Health Connect, where watches of different makers put them. Only the phone app loads this file.

const READ: HealthDataType[] = ['workouts', 'heartRate', 'distance', 'steps', 'totalCalories', 'calories'];

export const hasHealthConnect = async () => (await Health.isAvailable()).available;

/** Asks the member. After two refusals Android does not ask again, and only its settings help. */
export async function askPermission(): Promise<boolean> {
  return (await Health.requestAuthorization({ read: READ })).readAuthorized.includes('workouts');
}

export const isAllowed = async () => (await Health.checkAuthorization({ read: READ })).readAuthorized.includes('workouts');

export const openHealthConnect = () => Health.openHealthConnectSettings();

export async function readSessions(from: number, to: number): Promise<WatchSession[]> {
  const { workouts } = await Health.queryWorkouts({ startDate: new Date(from).toISOString(), endDate: new Date(to).toISOString(), limit: 200 });
  return workouts.map((w) => {
    const [start, end] = [Date.parse(w.startDate), Date.parse(w.endDate)];
    return { record: w.platformId ?? `${w.sourceId}:${start}`, type: w.workoutType, start, end, source: w.sourceId ?? 'unknown' };
  });
}

async function samples(dataType: HealthDataType, { start, end }: WatchSession): Promise<Sample[]> {
  try {
    // A little wider, because some apps round the times to whole minutes. limit 0 means all.
    const options = { dataType, startDate: new Date(start - 60_000).toISOString(), endDate: new Date(end + 60_000).toISOString(), limit: 0, ascending: true };
    return (await Health.readSamples(options)).samples.map((s) => ({ start: Date.parse(s.startDate), end: Date.parse(s.endDate), value: s.value, source: s.sourceId ?? 'unknown' }));
  } catch {
    // The member may allow workouts and leave out the rest.
    return [];
  }
}

export async function measure(session: WatchSession): Promise<Measured> {
  const [heart, distance, steps, total, active] = await Promise.all((['heartRate', 'distance', 'steps', 'totalCalories', 'calories'] as const).map((type) => samples(type, session)));
  return {
    meters: whole(amountIn(distance, session), 500_000),
    steps: whole(amountIn(steps, session), 200_000),
    kcal: whole(amountIn(total, session) ?? amountIn(active, session), 20_000),
    heart: heartByMinute(heart, session),
  };
}
