import type { HealthAnswers, Profile, ProfileAnswers, SavedHealth } from './options';
import { loadProgramChanges } from './programChanges';
import { supabase } from './supabase';
import { withAllowedDays } from '../lib/trainingDays';

const PROFILE_COLUMNS = 'member_number, first_name, sex, birth_year, height_cm, weight_kg, sport, goal, target_date, level, trained_lately, program_from, place, equipment, days_per_week, training_days, split, minutes';
const HEALTH_COLUMNS =
  'heart_condition, chest_pain, dizziness, joint_problem, heart_medicine, pregnancy, recent_birth, other_reason, questions_version, sore_areas, needs_doctor, doctor_agreed, doctor_agreed_on';

export interface Account {
  profile: Profile | null;
  health: SavedHealth | null;
}

export async function loadAccount(): Promise<Account> {
  const [profile, health] = await Promise.all([
    supabase.from('profiles').select(PROFILE_COLUMNS).maybeSingle().overrideTypes<Profile, { merge: false }>(),
    supabase.from('health_answers').select(HEALTH_COLUMNS).maybeSingle().overrideTypes<SavedHealth, { merge: false }>(),
    loadProgramChanges(),
  ]);
  if (profile.error) throw profile.error;
  if (health.error) throw health.error;
  return { profile: profile.data && withAllowedDays(profile.data), health: health.data };
}

// The database fills in whose row it is, so user_id is never sent.
export async function saveProfile(userId: string, profile: ProfileAnswers, isNew: boolean) {
  // An upsert would use up a member number on every change.
  if (!isNew) return updateProfile(userId, profile);
  const { error } = await supabase.from('profiles').insert(profile);
  if (error) throw error;
}

/** Changes some answers of a member who already has a profile. */
export async function updateProfile(userId: string, changes: Partial<ProfileAnswers>) {
  const { error } = await supabase.from('profiles').update(changes).eq('user_id', userId);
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

/** Deletes the profile and health answers together. The workouts stay. */
export async function resetAnswers() {
  const { error } = await supabase.rpc('reset_my_answers');
  if (error) throw error;
}

export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  // The account is gone, so only this device's session is left to clear.
  await supabase.auth.signOut({ scope: 'local' });
}
