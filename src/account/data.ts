import type { Body } from '../lib/body';
import type { HealthAnswers, Profile, SavedHealth } from './options';
import { supabase } from './supabase';

const PROFILE_COLUMNS = 'first_name, sex, height_cm, weight_kg, sport, goal, target_date, level, place, equipment, days_per_week, minutes';
const HEALTH_COLUMNS =
  'heart_condition, chest_pain, dizziness, joint_problem, heart_medicine, pregnancy, other_reason, sore_areas, needs_doctor, doctor_agreed';

export interface Account {
  profile: Profile | null;
  health: SavedHealth | null;
}

export async function loadAccount(): Promise<Account> {
  const [profile, health] = await Promise.all([
    supabase.from('profiles').select(PROFILE_COLUMNS).maybeSingle().overrideTypes<Profile, { merge: false }>(),
    supabase.from('health_answers').select(HEALTH_COLUMNS).maybeSingle().overrideTypes<SavedHealth, { merge: false }>(),
  ]);
  if (profile.error) throw profile.error;
  if (health.error) throw health.error;
  return { profile: profile.data, health: health.data };
}

// The database fills in whose row it is, so user_id is never sent.
export async function saveProfile(profile: Profile) {
  const { error } = await supabase.from('profiles').upsert(profile, { onConflict: 'user_id' });
  if (error) throw error;
}

/** Changes only gender, height and weight. The member already has a profile. */
export async function saveBody(userId: string, { sex, height_cm, weight_kg }: Body) {
  const { error } = await supabase.from('profiles').update({ sex, height_cm, weight_kg }).eq('user_id', userId);
  if (error) throw error;
}

export async function saveHealth(answers: HealthAnswers) {
  const { error } = await supabase.from('health_answers').upsert(answers, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function confirmDoctorAgreed(userId: string) {
  const { error } = await supabase.from('health_answers').update({ doctor_agreed: true }).eq('user_id', userId);
  if (error) throw error;
}

export async function deleteHealth(userId: string) {
  const { error } = await supabase.from('health_answers').delete().eq('user_id', userId);
  if (error) throw error;
}

export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  // The account is gone, so only this device's session is left to clear.
  await supabase.auth.signOut({ scope: 'local' });
}
