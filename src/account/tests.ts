import { useCallback, useEffect, useState } from 'react';
import { pushStartOf, type TestResult } from '../lib/startTest';
import { useAuth } from './AuthProvider';
import { updateProfile } from './data';
import { errorMessage } from './messages';
import { supabase } from './supabase';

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

/** Loads the tests of the signed-in member, newest first. */
export function useTests() {
  const userId = useAuth().user?.id;
  const [tests, setTests] = useState<TestResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('fitness_tests').select(COLUMNS).order('taken_on', { ascending: false }).overrideTypes<TestResult[], { merge: false }>();
      if (error) throw error;
      setTests(data);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    if (userId) reload();
  }, [userId, reload]);

  return { tests, error, reload };
}
