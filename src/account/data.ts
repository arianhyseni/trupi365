import type { HealthAnswers, Profile, ProfileAnswers, SavedHealth } from './options';
import { loadProgramChanges } from './programChanges';
import { rememberMember } from './member';
import { supabase } from './supabase';
import { readOwnDays, type OwnDay, type OwnProgram } from '../lib/ownProgram';
import { withAllowedDays } from '../lib/trainingDays';

const PROFILE_COLUMNS = 'member_number, first_name, avatar, sex, birth_year, height_cm, weight_kg, sport, goal, target_date, target_weight_kg, level, trained_lately, program_from, place, equipment, days_per_week, training_days, split, minutes, jumps, program_edits, push_start';
const HEALTH_COLUMNS =
  'heart_condition, chest_pain, dizziness, joint_problem, heart_medicine, pregnancy, recent_birth, other_reason, questions_version, sore_areas, needs_doctor, doctor_agreed, doctor_agreed_on';

export interface Account {
  profile: Profile | null;
  health: SavedHealth | null;
  /** The program the member made. */
  own: OwnProgram | null;
  /** The day of the last test, yyyy-mm-dd. */
  lastTest: string | null;
}

export async function loadAccount(): Promise<Account> {
  const [profile, health, own, test] = await Promise.all([
    supabase.from('profiles').select(PROFILE_COLUMNS).maybeSingle().overrideTypes<Profile, { merge: false }>(),
    supabase.from('health_answers').select(HEALTH_COLUMNS).maybeSingle().overrideTypes<SavedHealth, { merge: false }>(),
    supabase.from('own_programs').select('days, in_use').maybeSingle().overrideTypes<OwnProgram, { merge: false }>(),
    supabase.from('fitness_tests').select('taken_on').order('taken_on', { ascending: false }).limit(1).maybeSingle(),
    loadProgramChanges(),
  ]);
  if (profile.error) throw profile.error;
  if (health.error) throw health.error;
  if (own.error) throw own.error;
  if (test.error) throw test.error;
  rememberMember(profile.data);
  return { profile: profile.data && withAllowedDays(profile.data), health: health.data, own: own.data && { ...own.data, days: readOwnDays(own.data.days) }, lastTest: test.data?.taken_on ?? null };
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

/** Saves the program the member made, and they train with it from now on. */
export async function saveOwnProgram(days: OwnDay[]) {
  const { error } = await supabase.from('own_programs').upsert({ days, in_use: true }, { onConflict: 'user_id' });
  if (error) throw error;
}

/** Changes between the member's own program and the one of the site. */
export async function switchProgram(userId: string, in_use: boolean) {
  const { error } = await supabase.from('own_programs').update({ in_use }).eq('user_id', userId);
  if (error) throw error;
}

export async function deleteOwnProgram(userId: string) {
  const { error } = await supabase.from('own_programs').delete().eq('user_id', userId);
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
