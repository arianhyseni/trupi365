import { pushStartOf, type TestResult } from '../lib/startTest';
import { updateProfile } from './data';
import { supabase } from './supabase';
import { useMine } from './useMine';

const COLUMNS = 'taken_on, push_kind, push_count, chair_count, plank_seconds, waist_cm, pulse';

/** Only what was done is sent, so a second test on the same day keeps the rest of the first. */
export async function saveTest(result: TestResult) {
  const done = Object.fromEntries(Object.entries(result).filter(([, value]) => value !== null));
  const { error } = await supabase.from('fitness_tests').upsert(done, { onConflict: 'user_id,taken_on' });
  if (error) throw error;
}

/** Deletes one day. The program then starts with the push-up of the newest test that is left. */
export async function deleteTest(userId: string, taken_on: string, tests: TestResult[]) {
  const { error } = await supabase.from('fitness_tests').delete().eq('taken_on', taken_on);
  if (error) throw error;
  const left = tests.find((test) => test.taken_on !== taken_on && test.push_kind !== null);
  await updateProfile(userId, { push_start: left ? pushStartOf(left) : null });
}

async function loadTests(): Promise<TestResult[]> {
  const { data, error } = await supabase.from('fitness_tests').select(COLUMNS).order('taken_on', { ascending: false }).overrideTypes<TestResult[], { merge: false }>();
  if (error) throw error;
  return data;
}

/** Loads the tests of the signed-in member, newest first. */
export function useTests({ remembered = false } = {}) {
  const { value: tests, error, reload } = useMine('tests', loadTests, remembered);
  return { tests, error, reload };
}
