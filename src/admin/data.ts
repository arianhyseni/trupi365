import type { Goal, Level, Minutes, Sport } from '../account/options';
import { emailAbout, type Message } from '../account/chat';
import { supabase } from '../account/supabase';
import type { DaysPerWeek, Place } from '../data/plans';
import { Cancelled, sendFile } from './upload';
import { applyWording, type Wording } from '../i18n/wording';
import type { ExerciseChange, RuleChange } from '../lib/programChanges';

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
}

export type MemberState = 'all' | 'new' | 'finished' | 'unfinished' | 'active' | 'stopped' | 'idle' | 'blocked';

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
  /** Signs in with a code from the phone too. */
  second_step: boolean;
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

export type LogAction = 'block' | 'unblock' | 'delete' | 'make_admin' | 'remove_admin' | 'exercise' | 'announcement' | 'approve' | 'unapprove'
  | 'add_source' | 'delete_source' | 'approve_proposal' | 'decline_proposal' | 'comment_proposal' | 'reopen_proposal' | 'build_idea' | 'texts' | 'answer' | 'stop_messages' | 'allow_messages' | 'remove_second_step';

export interface LogRow {
  id: number;
  action: LogAction;
  created_at: string;
  exercise_id: string | null;
  /** How many exercises were approved, or lost their approval, at once. Or how many texts were changed. */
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
}

export interface WorkoutPage {
  total: number;
  workouts: { id: string; member_id: string; first_name: string | null; email: string | null; name: string; performed_on: string; minutes: number | null }[];
}

export const loadMembers = ({ search, sport, state, goal, place }: MemberSearch, firstRow: number, maxRows: number) =>
  call<MemberPage>('admin_members', {
    search, in_sport: sport, state, with_goal: goal, in_place: place, first_row: firstRow, max_rows: maxRows,
  });

/** Both days count. Null leaves that end open. */
export const loadWorkouts = (from: string | null, to: string | null, firstRow: number, maxRows: number) =>
  call<WorkoutPage>('admin_workouts', { from_day: from, to_day: to, first_row: firstRow, max_rows: maxRows });

export const loadMember = (member: string) => call<MemberDetail | null>('admin_member', { member });
export const setBlocked = (member: string, blocked: boolean) => call<void>('admin_set_blocked', { member, blocked });
export const removeSecondStep = (member: string) => call<void>('admin_remove_second_step', { member });
export const deleteMember = (member: string) => call<void>('admin_delete_member', { member });
export const setAdmin = (member: string, makeAdmin: boolean) => call<void>('admin_set_admin', { member, make_admin: makeAdmin });
export interface ConversationPage {
  total: number;
  /** Each with its last message. */
  conversations: { member_id: string; first_name: string | null; email: string | null; body: string; from_team: boolean; created_at: string; is_new: boolean; stopped: boolean }[];
}
export const loadConversations = (firstRow: number, maxRows: number) => call<ConversationPage>('admin_conversations', { first_row: firstRow, max_rows: maxRows });
/** Opening it marks the member's messages as read. */
export const loadConversation = (member: string) => call<{ first_name: string | null; email: string | null; stopped: boolean; messages: Message[] } | null>('admin_conversation', { member });
/** The member can't write any more, or can again. Everything else in the account stays. */
export const stopMessages = (member: string, stopped: boolean) => call<void>('admin_stop_messages', { member, stopped });
export async function answer(member: string, id: string, message: string) {
  await call<void>('admin_answer', { member, message_id: id, message });
  emailAbout(id);
}

export const loadAdmins = () => call<AdminRow[]>('admin_list_admins');
export const loadLog = () => call<LogRow[]>('admin_list_log');

export const loadAnnouncement = () => call<Announcement | null>('admin_announcement');
export const saveAnnouncement = ({ text, english, active, ends_on }: Announcement) =>
  call<void>('admin_save_announcement', { new_text: text, new_english: english, is_active: active, last_day: ends_on });

export const saveExerciseEdit = (id: string, edit: { english: string; steps: string; englishSteps: string; hidden: boolean; approved: boolean }) =>
  call<void>('admin_save_exercise', {
    id, new_name: '', new_english: edit.english, new_steps: edit.steps, new_english_steps: edit.englishSteps, is_hidden: edit.hidden, is_approved: edit.approved,
  });

/** The newest changed texts. The panel uses them from here on. */
export async function loadWording(): Promise<Wording> {
  const wording = await call<Wording>('text_changes');
  applyWording(wording);
  return wording;
}

export interface TextChange {
  /** The text or exercise name in the code. */
  original: string;
  albanian: string;
}
/** Answers how many texts really changed. */
export const saveTexts = (changes: TextChange[]) => call<number>('admin_save_texts', { changes });

/** Changes only the approved mark. Answers how many exercises really changed. */
export const approveExercises = (ids: string[], approved: boolean) => call<number>('admin_approve_exercises', { ids, is_approved: approved });

export interface Source {
  id: string;
  kind: 'file' | 'link' | 'note';
  title: string;
  file_path: string | null;
  url: string | null;
  body: string | null;
  created_at: string;
  read_at: string | null;
  proposals: number;
  /** The last time Claude read it by itself. */
  reading: { finished: boolean; started_at: string; error: ReadingProblem | null } | null;
}

/** Why Claude could not read a source by itself. "partial" means that some parts of it were read. */
export type ReadingProblem = 'limit' | 'credit' | 'key' | 'too_big' | 'unreadable' | 'partial' | 'failed';

export type ProposalStatus = 'open' | 'commented' | 'approved' | 'declined';

export type Proposal = {
  id: number;
  title: string;
  reason: string;
  audience: string;
  origin: string;
  /** The source it was read from. Null when that was deleted, or was never on the page. */
  source_id: string | null;
  status: ProposalStatus;
  comment: string | null;
  decided_at: string | null;
  /** What Claude would decide, and why. Null when it gave no advice. */
  advice: 'yes' | 'no' | null;
  advice_why: string | null;
  /** When an accepted idea went live. */
  built_at: string | null;
  /** When the super admin pressed the button, where Claude builds it, and the pull request once there is one. */
  build_started_at: string | null;
  build_url: string | null;
  build_pr: number | null;
} & ({ kind: 'rule'; change: RuleChange } | { kind: 'exercise'; change: ExerciseChange } | { kind: 'option'; change: null });

export const loadKnowledge = () => call<{ sources: Source[]; proposals: Proposal[]; spent: number; limit: number }>('admin_knowledge');
export const addLink = (title: string, url: string) => call<void>('admin_add_source', { kind: 'link', title, url });
export const addNote = (title: string, body: string) => call<void>('admin_add_source', { kind: 'note', title, body });

/** The same limit as the storage has. */
export const MAX_FILE_MB = 50;
export const files = supabase.storage.from('knowledge');

export async function addFile(file: File, onProgress?: (sent: number) => void, signal?: AbortSignal) {
  const ending = /\.(\w{1,8})$/.exec(file.name)?.[1].toLowerCase() ?? 'bin';
  const path = `${crypto.randomUUID()}.${ending}`;
  await sendFile(path, file, { onProgress, signal });
  try {
    if (signal?.aborted) throw new Cancelled();
    await call<void>('admin_add_source', { kind: 'file', title: file.name.slice(0, 200), file_path: path });
  } catch (e) {
    // A file that is not in the list could never be found again.
    await files.remove([path]);
    throw e;
  }
}

/** An address that opens the private file for five minutes. */
export async function fileAddress(path: string): Promise<string> {
  const { data, error } = await files.createSignedUrl(path, 300);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteSource({ id, file_path }: Source) {
  if (file_path) {
    const { error } = await files.remove([file_path]);
    if (error) throw error;
  }
  await call<void>('admin_delete_source', { source: id });
}

export const decideProposal = (id: number, decision: ProposalStatus, more: { value?: number | number[]; comment?: string } = {}) =>
  call<void>('admin_decide_proposal', { proposal: id, decision, new_value: more.value ?? null, new_comment: more.comment ?? null });

export const saveBuild = (id: number, step: 'ready' | 'live' | 'stopped', pr: number) => call<void>('admin_save_build', { proposal: id, step, pr });
