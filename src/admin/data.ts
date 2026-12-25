import type { Goal, Level, Minutes, Sport } from '../account/options';
import { supabase } from '../account/supabase';
import type { DaysPerWeek, Place } from '../data/plans';

export type AdminRole = 'super' | 'admin';

export interface Overview {
  members: number;
  new_members: number;
  with_profile: number;
  trained: number;
  workouts: number;
  blocked: number;
  sports: Partial<Record<Sport, number>>;
  goals: Partial<Record<Goal, number>>;
  places: Partial<Record<Place, number>>;
  weeks: { start: string; members: number; workouts: number }[];
}

export type MemberState = 'all' | 'new' | 'finished' | 'unfinished' | 'active' | 'blocked';

export interface MemberRow {
  id: string;
  email: string | null;
  created_at: string;
  first_name: string | null;
  sport: Sport | null;
  role: AdminRole | null;
  blocked: boolean;
  last_workout: string | null;
  workouts: number;
}

export interface MemberPage {
  total: number;
  members: MemberRow[];
}

export interface MemberDetail {
  id: string;
  email: string | null;
  created_at: string;
  confirmed: boolean;
  blocked: boolean;
  role: AdminRole | null;
  profile: {
    first_name: string;
    sport: Sport | null;
    goal: Goal;
    target_date: string | null;
    level: Level;
    place: Place;
    days_per_week: DaysPerWeek;
    minutes: Minutes;
  } | null;
  workout_count: number;
  workouts: { id: string; name: string; performed_on: string; minutes: number | null }[];
}

export interface AdminRow {
  id: string;
  email: string;
  first_name: string | null;
  role: AdminRole;
  created_at: string;
}

export type LogAction = 'block' | 'unblock' | 'delete' | 'make_admin' | 'remove_admin' | 'exercise' | 'announcement' | 'approve' | 'unapprove';

export interface LogRow {
  id: number;
  action: LogAction;
  created_at: string;
  exercise_id: string | null;
  /** How many exercises were approved, or lost their approval, at once. */
  amount: number | null;
  admin: string | null;
  member_id: string | null;
  member: string | null;
}

export interface Announcement {
  text: string;
  /** Empty while there is no English text. Then nobody sees the message in English. */
  english: string;
  active: boolean;
  ends_on: string | null;
}

/** Every admin function in the database checks the role itself, so nothing here decides who may do what. */
async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw error;
  return data as T;
}

export const loadOverview = () => call<Overview>('admin_overview');

export interface MemberSearch {
  search: string;
  sport: Sport | null;
  state: MemberState;
  goal: Goal | null;
  place: Place | null;
  /** The Monday of the week they joined. */
  joinedWeek: string | null;
}

export interface WorkoutPage {
  total: number;
  workouts: { id: string; member_id: string; first_name: string | null; email: string | null; name: string; performed_on: string; minutes: number | null }[];
}

export const loadMembers = ({ search, sport, state, goal, place, joinedWeek }: MemberSearch, firstRow: number, maxRows: number) =>
  call<MemberPage>('admin_members', {
    search, in_sport: sport, state, with_goal: goal, in_place: place, joined_week: joinedWeek, first_row: firstRow, max_rows: maxRows,
  });

/** Both days count. Null leaves that end open. */
export const loadWorkouts = (from: string | null, to: string | null, firstRow: number, maxRows: number) =>
  call<WorkoutPage>('admin_workouts', { from_day: from, to_day: to, first_row: firstRow, max_rows: maxRows });

export const loadMember = (member: string) => call<MemberDetail | null>('admin_member', { member });
export const setBlocked = (member: string, blocked: boolean) => call<void>('admin_set_blocked', { member, blocked });
export const deleteMember = (member: string) => call<void>('admin_delete_member', { member });
export const setAdmin = (member: string, makeAdmin: boolean) => call<void>('admin_set_admin', { member, make_admin: makeAdmin });
export const loadAdmins = () => call<AdminRow[]>('admin_list_admins');
export const loadLog = () => call<LogRow[]>('admin_list_log');

export const loadAnnouncement = () => call<Announcement | null>('admin_announcement');
export const saveAnnouncement = ({ text, english, active, ends_on }: Announcement) =>
  call<void>('admin_save_announcement', { new_text: text, new_english: english, is_active: active, last_day: ends_on });

export const saveExerciseEdit = (id: string, edit: { name: string; english: string; steps: string; englishSteps: string; hidden: boolean; approved: boolean }) =>
  call<void>('admin_save_exercise', {
    id, new_name: edit.name, new_english: edit.english, new_steps: edit.steps, new_english_steps: edit.englishSteps, is_hidden: edit.hidden, is_approved: edit.approved,
  });

/** Changes only the approved mark. Answers how many exercises really changed. */
export const approveExercises = (ids: string[], approved: boolean) => call<number>('admin_approve_exercises', { ids, is_approved: approved });
