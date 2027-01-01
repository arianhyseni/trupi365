import type { HealthAnswers, Profile, ProfileAnswers, SavedHealth } from './options';
import { loadProgramChanges } from './programChanges';
import { rememberMember } from './member';
import { offerUndo } from './undo';
import program from '../assets/objects/program.webp';
import { t } from '../i18n';
import { toast } from '../lib/toast';
import { supabase } from './supabase';
import { loadMemberExercises } from './memberExercises';
import { todayIso } from '../lib/date';
import { readPlan } from '../lib/ownPlan';
import { programName, readOwnDays, type OwnProgram } from '../lib/ownProgram';
import type { Competition } from '../lib/powerlifting';
import { withAllowedDays } from '../lib/trainingDays';

const PROFILE_COLUMNS = 'member_number, first_name, avatar, sex, birth_year, height_cm, weight_kg, sport, goal, target_date, target_weight_kg, level, trained_lately, program_from, place, equipment, days_per_week, training_days, split, minutes, jumps, program_edits, push_start';
const HEALTH_COLUMNS =
  'heart_condition, chest_pain, dizziness, joint_problem, heart_medicine, pregnancy, recent_birth, other_reason, questions_version, sore_areas, needs_doctor, doctor_agreed, doctor_agreed_on';

export interface Account {
  profile: Profile | null;
  health: SavedHealth | null;
  /** The programs the member made, by folder and name. */
  programs: OwnProgram[];
  /** The one they train with now, or null with the program of the site. */
  own: OwnProgram | null;
  /** The heaviest weight for one repetition by exercise, as the member typed it. */
  maxes: Record<string, number>;
  /** The day of the last test, yyyy-mm-dd. */
  lastTest: string | null;
}

export async function loadAccount(): Promise<Account> {
  const [profile, health, programs, maxes, test] = await Promise.all([
    supabase.from('profiles').select(PROFILE_COLUMNS).maybeSingle().overrideTypes<Profile, { merge: false }>(),
    supabase.from('health_answers').select(HEALTH_COLUMNS).maybeSingle().overrideTypes<SavedHealth, { merge: false }>(),
    supabase.from('own_programs').select('id, name, folder, days, plan, started_on, in_use').order('folder').order('name').order('id').overrideTypes<OwnProgram[], { merge: false }>(),
    supabase.from('lift_maxes').select('exercise, kg').overrideTypes<{ exercise: string; kg: number }[], { merge: false }>(),
    supabase.from('fitness_tests').select('taken_on').order('taken_on', { ascending: false }).limit(1).maybeSingle(),
    loadProgramChanges(),
    loadMemberExercises(),
  ]);
  if (profile.error) throw profile.error;
  if (health.error) throw health.error;
  if (programs.error) throw programs.error;
  if (maxes.error) throw maxes.error;
  if (test.error) throw test.error;
  rememberMember(profile.data);
  const kgs = Object.fromEntries(maxes.data.map((m) => [m.exercise, Number(m.kg)]));
  const own = programs.data.map((p) => ({ ...p, days: readOwnDays(p.days), plan: readPlan(p.plan), maxes: kgs }));
  return { profile: profile.data && withAllowedDays(profile.data), health: health.data, programs: own, own: own.find((p) => p.in_use) ?? null, maxes: kgs, lastTest: test.data?.taken_on ?? null };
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

/** Saves one of the member's programs and gives back its id. Without an id it is a new one. */
export async function saveOwnProgram(id: string | null, program: Partial<Pick<OwnProgram, 'name' | 'folder' | 'days' | 'plan' | 'started_on'>>): Promise<string> {
  const table = supabase.from('own_programs');
  const { data, error } = await (id ? table.update(program).eq('id', id) : table.insert(program)).select('id').single();
  if (error) throw error;
  return data.id as string;
}

/** Trains with one of the member's programs from now on, or with the one of the site when it is null. */
export async function trainWith(id: string | null) {
  const { error } = await supabase.rpc('use_own_program', { program: id, today: todayIso() });
  if (error) throw error;
}

async function deleteOwnProgram(id: string) {
  const { error } = await supabase.from('own_programs').delete().eq('id', id);
  if (error) throw error;
}

/** Null goes back to the estimate from the workouts. */
export async function saveMax(exercise: string, kg: number | null) {
  const table = supabase.from('lift_maxes');
  const { error } = await (kg === null ? table.delete().eq('exercise', exercise) : table.upsert({ exercise, kg }, { onConflict: 'user_id,exercise' }));
  if (error) throw error;
}

export async function loadCompetition(): Promise<Competition | null> {
  const { data, error } = await supabase.from('competitions').select('held_on, attempts').maybeSingle().overrideTypes<Competition, { merge: false }>();
  if (error) throw error;
  return data;
}

/** Null takes the competition out. */
export async function saveCompetition(userId: string, competition: Competition | null) {
  const table = supabase.from('competitions');
  const { error } = await (competition ? table.upsert(competition, { onConflict: 'user_id' }) : table.delete().eq('user_id', userId));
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

/** Deletes a program and offers to bring it back. It comes back under a new id, in use when it was. */
export async function deleteProgramWithUndo({ id, name, folder, days, plan, started_on, in_use }: OwnProgram) {
  await deleteOwnProgram(id);
  offerUndo(t('Programi u fshi'), programName({ name }), async () => {
    const back = await saveOwnProgram(null, { name, folder, days, plan, started_on });
    if (in_use) await trainWith(back);
  });
}

/** Says which program the week follows from now on. */
export const nowTraining = (name: string) => toast({ look: 'ready', image: program, title: t('Programi u ndërrua'), text: t('Tani stërvitesh me: {name}', { name }) });
