import { useCallback, useEffect, useState } from 'react';
import type { MeasuredPart } from '../data/measurements';
import { useAuth } from './AuthProvider';
import { errorMessage } from './messages';
import { supabase } from './supabase';
import { onRestored } from './undo';

export interface Measurement {
  part: MeasuredPart;
  /** yyyy-mm-dd */
  measured_on: string;
  cm: number;
}

export interface Measurements {
  /** The member agreed that their measurements are kept. */
  agreed: boolean;
  /** Oldest first. */
  all: Measurement[];
}

/** Supabase never sends more rows than this at once. */
const PAGE = 1000;

async function loadAll(): Promise<Measurement[]> {
  const all: Measurement[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from('measurements').select('part, measured_on, cm').order('measured_on').order('part')
      .range(all.length, all.length + PAGE - 1)
      .overrideTypes<Measurement[], { merge: false }>();
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE) return all;
  }
}

async function loadMeasurements(): Promise<Measurements> {
  const [consent, all] = await Promise.all([supabase.from('measurement_consent').select('consented_at').maybeSingle(), loadAll()]);
  if (consent.error) throw consent.error;
  return { agreed: consent.data !== null, all };
}

export async function agreeToMeasurements(userId: string) {
  const { error } = await supabase.from('measurement_consent').insert({ user_id: userId });
  if (error) throw error;
}

/** Takes back the consent. The database deletes every measurement with it. */
export async function deleteMeasurements(userId: string) {
  const { error } = await supabase.from('measurement_consent').delete().eq('user_id', userId);
  if (error) throw error;
}

// The database fills in whose row it is, so user_id is never sent.
export async function saveMeasurement(measurement: Measurement) {
  const { error } = await supabase.from('measurements').upsert(measurement, { onConflict: 'user_id,part,measured_on' });
  if (error) throw error;
}

export async function deleteMeasurement({ part, measured_on }: Measurement) {
  const { error } = await supabase.from('measurements').delete().eq('part', part).eq('measured_on', measured_on);
  if (error) throw error;
}

/** Loads the measurements of the signed-in member. */
export function useMeasurements() {
  const userId = useAuth().user?.id;
  const [measurements, setMeasurements] = useState<Measurements | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setMeasurements(await loadMeasurements());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    if (userId) reload();
  }, [userId, reload]);
  useEffect(() => onRestored(reload), [reload]);

  return { measurements, error, reload };
}
