import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, expect, it } from 'vitest';

// Runs the real migrations in an in-memory Postgres, with a small stand-in for Supabase's auth schema.
const ANA = '00000000-0000-0000-0000-00000000000a';
const BESA = '00000000-0000-0000-0000-00000000000b';
const migrations = new URL('../migrations/', import.meta.url);

const db = new PGlite();

/** Runs SQL the way Supabase does for a request: as a role, with the user's id. aal2 is a session that also entered the code from the phone. */
async function as(user: string | null, sql: string, aal: 'aal1' | 'aal2' = 'aal2') {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ aal })]);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return tx.query<Record<string, unknown>>(sql);
  });
}

const saveProfile = (name: string) => `
  insert into public.profiles (first_name, sex, goal, level, place, days_per_week, minutes)
  values ('${name}', 'f', 'fitness', 'beginner', 'home', 3, 20)
  on conflict (user_id) do update set first_name = excluded.first_name`;

const saveHealth = (chestPain: boolean) => `
  insert into public.health_answers (heart_condition, chest_pain, dizziness, joint_problem, heart_medicine, pregnancy, other_reason)
  values (false, ${chestPain}, false, false, false, false, false)
  on conflict (user_id) do update set chest_pain = excluded.chest_pain`;

const WORKOUT = '00000000-0000-0000-0000-000000000001';

/** The same statement the site's save sends. */
const saveWorkout = (name: string, exercises = '[]') => `
  insert into public.workouts (id, name, performed_on, minutes, exercises)
  values ('${WORKOUT}', '${name}', '2026-12-24', 30, '${exercises}')
  on conflict (id) do update set id = excluded.id, name = excluded.name, performed_on = excluded.performed_on,
    minutes = excluded.minutes, exercises = excluded.exercises`;

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, created_at timestamptz default now(), email_confirmed_at timestamptz default now(), banned_until timestamptz);
    create table auth.sessions (user_id uuid references auth.users (id) on delete cascade);
    create type auth.factor_status as enum ('unverified', 'verified');
    create table auth.mfa_factors (user_id uuid references auth.users (id) on delete cascade, status auth.factor_status);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable
      as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema public, auth, storage to anon, authenticated;
    grant select, insert, delete on storage.objects to anon, authenticated;`);
  for (const file of readdirSync(migrations).sort()) await db.exec(readFileSync(new URL(file, migrations), 'utf8'));
});

beforeEach(async () => {
  await db.exec(`delete from auth.users; insert into auth.users (id, email) values ('${ANA}', 'ana@example.com'), ('${BESA}', 'besa@example.com')`);
  for (const [id, name] of [[ANA, 'Ana'], [BESA, 'Besa']]) {
    await as(id, saveProfile(name));
    await as(id, saveHealth(false));
  }
});

it('shows members only their own rows', async () => {
  expect((await as(ANA, 'select first_name from public.profiles')).rows).toEqual([{ first_name: 'Ana' }]);
  expect((await as(ANA, 'select user_id from public.health_answers')).rows).toEqual([{ user_id: ANA }]);
});

it('does not let members change or delete the rows of others', async () => {
  await as(ANA, `update public.profiles set first_name = 'X' where user_id = '${BESA}'`);
  await as(ANA, `update public.health_answers set chest_pain = true where user_id = '${BESA}'`);
  await as(ANA, `delete from public.health_answers where user_id = '${BESA}'`);
  expect((await as(BESA, 'select first_name from public.profiles')).rows).toEqual([{ first_name: 'Besa' }]);
  expect((await as(BESA, 'select chest_pain from public.health_answers')).rows).toEqual([{ chest_pain: false }]);
});

it('does not let members choose the owner or the consent time', async () => {
  await expect(as(ANA, `update public.profiles set user_id = '${BESA}'`)).rejects.toThrow(/permission denied/);
  await expect(as(ANA, `insert into public.health_answers (user_id) values ('${BESA}')`)).rejects.toThrow(/permission denied/);
  await expect(as(ANA, `update public.health_answers set consented_at = '2020-01-01'`)).rejects.toThrow(/permission denied/);
});

it('keeps workouts private to the member who did them', async () => {
  await as(ANA, saveWorkout('A'));
  await as(ANA, saveWorkout('B'));
  expect((await as(ANA, 'select name from public.workouts')).rows).toEqual([{ name: 'B' }]);
  expect((await as(BESA, 'select name from public.workouts')).rows).toEqual([]);
  await expect(as(BESA, saveWorkout('X'))).rejects.toThrow(/row-level security/);
  await as(BESA, `update public.workouts set name = 'X'`);
  await as(BESA, 'delete from public.workouts');
  await expect(as(ANA, `update public.workouts set user_id = '${BESA}'`)).rejects.toThrow(/permission denied/);
  expect((await as(ANA, 'select name from public.workouts')).rows).toEqual([{ name: 'B' }]);
  await as(ANA, 'delete from public.workouts');
  expect((await as(ANA, 'select name from public.workouts')).rows).toEqual([]);
});

it('keeps the diary of a workout', async () => {
  await as(ANA, saveWorkout('A'));
  const write = (values: string) => as(ANA, `update public.workouts set ${values} where id = '${WORKOUT}'`);
  await write(`note = 'Mirë', tiredness = 4, recovery = 2`);
  await expect(write('tiredness = 6')).rejects.toThrow(/check constraint/);
  await expect(write('recovery = 0')).rejects.toThrow(/check constraint/);
  await expect(write(`note = '${'x'.repeat(1001)}'`)).rejects.toThrow(/check constraint/);
  // Changing the sets later leaves the diary as it is.
  await as(ANA, saveWorkout('B'));
  expect((await as(ANA, 'select name, note, tiredness, recovery from public.workouts')).rows).toEqual([{ name: 'B', note: 'Mirë', tiredness: 4, recovery: 2 }]);
  expect((await as(BESA, 'select note from public.workouts')).rows).toEqual([]);
  await as(ANA, 'delete from public.workouts');
});

it('rejects workouts that are not a list or are far too long', async () => {
  await expect(as(ANA, saveWorkout('A', '{}'))).rejects.toThrow(/check constraint/);
  await expect(as(ANA, saveWorkout('A', JSON.stringify(['x'.repeat(60000)])))).rejects.toThrow(/check constraint/);
});

it('gives visitors nothing', async () => {
  for (const sql of ['select * from public.profiles', 'select * from public.health_answers', saveProfile('X'), 'select * from public.workouts', saveWorkout('X'), 'select public.delete_my_account()'])
    await expect(as(null, sql)).rejects.toThrow(/permission denied/);
});

it('keeps the chosen sport, and lets older profiles go without one', async () => {
  const sport = async () => (await as(ANA, 'select sport from public.profiles')).rows[0].sport;
  expect(await sport()).toBeNull();
  await as(ANA, `update public.profiles set sport = 'swimming'`);
  await as(ANA, saveProfile('Ana'));
  expect(await sport()).toBe('swimming');
});

it('keeps height and weight, and lets members leave them empty', async () => {
  const body = async () => (await as(ANA, 'select height_cm, weight_kg::float from public.profiles')).rows[0];
  expect(await body()).toEqual({ height_cm: null, weight_kg: null });
  await as(ANA, 'update public.profiles set height_cm = 172, weight_kg = 68.5');
  expect(await body()).toEqual({ height_cm: 172, weight_kg: 68.5 });
  await as(ANA, 'update public.profiles set height_cm = null, weight_kg = null');
  expect(await body()).toEqual({ height_cm: null, weight_kg: null });
});

it('keeps the chosen picture, and lets members go back to none', async () => {
  const avatar = async () => (await as(ANA, 'select avatar from public.profiles')).rows[0].avatar;
  expect(await avatar()).toBeNull();
  await as(ANA, `update public.profiles set avatar = 'f-25-3'`);
  expect(await avatar()).toBe('f-25-3');
  await as(ANA, 'update public.profiles set avatar = null');
  expect(await avatar()).toBeNull();
});

it('works out who should see a doctor first', async () => {
  const needsDoctor = async () => (await as(ANA, 'select needs_doctor from public.health_answers')).rows[0].needs_doctor;
  expect(await needsDoctor()).toBe(false);
  await as(ANA, saveHealth(true));
  expect(await needsDoctor()).toBe(true);
});

it("keeps the doctor's yes until a health answer changes, and does not count it as a new consent", async () => {
  const read = async () => (await as(ANA, 'select doctor_agreed, consented_at from public.health_answers')).rows[0];
  await as(ANA, saveHealth(true));
  const before = await read();
  expect(before.doctor_agreed).toBe(false);
  await as(ANA, 'update public.health_answers set doctor_agreed = true');
  expect(await read()).toEqual({ doctor_agreed: true, consented_at: before.consented_at });

  await as(ANA, saveHealth(true));
  const saved = await read();
  expect(saved.doctor_agreed).toBe(true);
  expect(saved.consented_at).not.toEqual(before.consented_at);
  await as(ANA, saveHealth(false));
  expect((await read()).doctor_agreed).toBe(false);
});

it('gives every member their own number, which they cannot choose', async () => {
  const numberOf = async (id: string) => (await as(id, 'select member_number from public.profiles')).rows[0].member_number;
  const before = await numberOf(ANA);
  expect(before).not.toBe(await numberOf(BESA));
  await as(ANA, `update public.profiles set first_name = 'Ana B'`);
  expect(await numberOf(ANA)).toBe(before);
  await expect(as(ANA, 'update public.profiles set member_number = default')).rejects.toThrow(/permission denied/);
});

it('lets members start again without losing workouts, and touches nobody else', async () => {
  const count = async (id: string, table: string) => (await as(id, `select 1 from public.${table}`)).rows.length;
  const numberOf = async () => (await as(ANA, 'select member_number from public.profiles')).rows[0].member_number;
  const before = await numberOf();
  await as(ANA, saveWorkout('A'));
  await as(ANA, 'select public.reset_my_answers()');
  expect([await count(ANA, 'profiles'), await count(ANA, 'health_answers'), await count(ANA, 'workouts')]).toEqual([0, 0, 1]);
  expect([await count(BESA, 'profiles'), await count(BESA, 'health_answers')]).toEqual([1, 1]);
  await as(ANA, saveProfile('Ana'));
  expect(await numberOf()).not.toBe(before);
  await expect(as(null, 'select public.reset_my_answers()')).rejects.toThrow(/permission denied/);
});

it('starts the first weeks again when the answer about recent training changes', async () => {
  const from = async () => (await as(ANA, `select program_from = current_date as today from public.profiles`)).rows[0].today;
  await db.query(`update public.profiles set program_from = '2026-01-01'`);
  await as(ANA, `update public.profiles set birth_year = 1990`);
  expect(await from()).toBe(false);
  await as(ANA, `update public.profiles set trained_lately = false`);
  expect(await from()).toBe(true);
  await expect(as(ANA, `update public.profiles set program_from = '2020-01-01'`)).rejects.toThrow(/permission denied/);
});

it('sends members to a doctor after a birth, and keeps the day the doctor agreed', async () => {
  const read = async () => (await as(ANA, 'select needs_doctor, doctor_agreed, doctor_agreed_on = current_date as today from public.health_answers')).rows[0];
  await as(ANA, 'update public.health_answers set recent_birth = true, questions_version = 2');
  expect(await read()).toEqual({ needs_doctor: true, doctor_agreed: false, today: null });
  await as(ANA, 'update public.health_answers set doctor_agreed = true');
  expect(await read()).toEqual({ needs_doctor: true, doctor_agreed: true, today: true });
  await as(ANA, 'update public.health_answers set recent_birth = false');
  expect(await read()).toEqual({ needs_doctor: false, doctor_agreed: false, today: null });
});

it('does not let members confirm for others', async () => {
  await as(ANA, `update public.health_answers set doctor_agreed = true where user_id = '${BESA}'`);
  expect((await as(BESA, 'select doctor_agreed from public.health_answers')).rows).toEqual([{ doctor_agreed: false }]);
});

it('rejects values that the forms do not offer', async () => {
  for (const days of ['0', '0,2', '0,2,2', '4,2,0', '0,2,7', '0,2,null', '0,1,2,3']) await expect(as(ANA, `update public.profiles set training_days = '{${days}}'`)).rejects.toThrow(/check constraint/);
  await as(ANA, `update public.profiles set training_days = '{1,3,6}'`);
  await expect(as(ANA, 'update public.profiles set days_per_week = 2')).rejects.toThrow(/check constraint/);
  await as(ANA, `update public.profiles set days_per_week = 2, training_days = '{0,6}'`);
  await as(ANA, `update public.profiles set days_per_week = 6, training_days = '{0,1,2,3,4,6}', split = 'pushPullLegsTwice'`);
  for (const days of ['0,1,2,3,4,4', '0,1,2,3,5,4', '0,1,2,3,4']) await expect(as(ANA, `update public.profiles set training_days = '{${days}}'`)).rejects.toThrow(/check constraint/);
  for (const change of [`goal = 'x'`, `split = 'a b'`, `sport = 'x'`, `days_per_week = 7`, `height_cm = 17`, `avatar = 'https://x'`, `avatar = 'f-25-6'`, `weight_kg = 685`, `equipment = '{barbell}'`, `first_name = '  '`])
    await expect(as(ANA, `update public.profiles set ${change}`)).rejects.toThrow(/check constraint/);
});

it('keeps what a member changed in the program, within limits', async () => {
  const saved = async (user: string) => (await as(user, 'select program_edits, jumps from public.profiles')).rows[0];
  expect(await saved(ANA)).toEqual({ program_edits: [], jumps: false });
  const edits = [{ workout: 'Trup i plotë A', at: ['squat', 0], from: 'gobletSquat', to: null }, { workout: 'Trup i plotë A', add: 'plank' }];
  await as(ANA, `update public.profiles set program_edits = '${JSON.stringify(edits)}', jumps = true`);
  expect(await saved(ANA)).toEqual({ program_edits: edits, jumps: true });
  expect(await saved(BESA)).toEqual({ program_edits: [], jumps: false });
  for (const wrong of ['{}', '"x"', JSON.stringify(Array(101).fill(1)), JSON.stringify(['x'.repeat(20_000)])])
    await expect(as(ANA, `update public.profiles set program_edits = '${wrong}'`)).rejects.toThrow(/check constraint/);
});

it('deletes the account with all its data, and only that account', async () => {
  await as(ANA, saveWorkout('A'));
  await as(ANA, 'select public.delete_my_account()');
  expect((await db.query('select id from public.workouts')).rows).toEqual([]);
  expect((await db.query('select id from auth.users')).rows).toEqual([{ id: BESA }]);
  for (const table of ['profiles', 'health_answers'])
    expect((await db.query(`select user_id from public.${table}`)).rows).toEqual([{ user_id: BESA }]);
});

const makeAdmin = (id: string, role: string) => db.query(`insert into public.admins (user_id, role) values ('${id}', '${role}')`);
/** Calls a function that returns JSON. */
const call = async (user: string, sql: string) => (await as(user, `select public.${sql} as result`)).rows[0].result as any;
const saveExercise = `admin_save_exercise('squat', ' Ulje ', '', '', ' Sit back ', true, false)`;

const adminCalls = [
  'admin_overview()', 'admin_members()', `admin_member('${BESA}')`, `admin_set_blocked('${BESA}', true)`, `admin_delete_member('${BESA}')`, `admin_remove_second_step('${BESA}')`,
  `admin_set_admin('${ANA}', true)`, 'admin_list_admins()', saveExercise, 'admin_announcement()', `admin_save_announcement('X', '', true, null)`, 'admin_list_log()', 'admin_workouts()',
  `admin_approve_exercises('{squat}', true)`, `admin_save_texts('[]')`,
  'admin_knowledge()', `admin_add_source('note', 'X', body => 'X')`, `admin_delete_source('${WORKOUT}')`, `admin_decide_proposal(1, 'approved')`, `admin_start_reading('${WORKOUT}', 1)`,
  'admin_start_build(1)', `admin_save_build(1, 'live')`,
  'admin_conversations()', `admin_conversation('${BESA}')`, `admin_answer('${BESA}', gen_random_uuid(), 'X')`, `admin_stop_messages('${BESA}', true)`,
];

it('keeps the admin panel closed to members and visitors', async () => {
  for (const sql of adminCalls) {
    await expect(as(ANA, `select public.${sql}`)).rejects.toThrow(/Not allowed/);
    await expect(as(null, `select public.${sql}`)).rejects.toThrow(/permission denied/);
  }
  for (const user of [ANA, null])
    for (const sql of [
      'select * from public.admins', `insert into public.admins values ('${ANA}', 'super')`, 'select * from public.admin_log',
      `insert into public.exercise_edits (exercise_id) values ('squat')`, `insert into public.announcement (text, active) values ('X', true)`,
    ]) await expect(as(user, sql)).rejects.toThrow(/permission denied/);
  expect(await call(ANA, 'my_admin_role()')).toBeNull();
});

it('opens nothing for an admin who did not enter the code from the phone', async () => {
  await makeAdmin(ANA, 'super');
  for (const sql of adminCalls) await expect(as(ANA, `select public.${sql}`, 'aal1')).rejects.toThrow(/Not allowed/);
  const roles = 'select public.my_admin_role() as role, public.my_admin_account() as account';
  expect((await as(ANA, roles, 'aal1')).rows).toEqual([{ role: null, account: 'super' }]);
  expect((await as(ANA, roles)).rows).toEqual([{ role: 'super', account: 'super' }]);
  expect((await as(BESA, roles)).rows).toEqual([{ role: null, account: null }]);
  await expect(as(null, 'select public.my_admin_account()')).rejects.toThrow(/permission denied/);
  await expect(as(ANA, `insert into storage.objects (bucket_id, name) values ('knowledge', 'a.pdf')`, 'aal1')).rejects.toThrow(/row-level security/);
});

const connectPhone = (id: string, status = 'verified') => db.query(`insert into auth.mfa_factors (user_id, status) values ('${id}', '${status}')`);

it('opens nothing without the code for a member who turned on the second step', async () => {
  await connectPhone(ANA);
  // Every table that members reach asks, also one that comes later. The changed exercises are public.
  const { rows } = await db.query(`select distinct table_name from information_schema.role_column_grants g
    where grantee = 'authenticated' and table_schema = 'public' and table_name <> 'exercise_edits' and not exists (
      select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = g.table_name and p.permissive = 'RESTRICTIVE' and p.cmd = 'ALL' and p.qual ~ 'second_step_done')`);
  expect(rows).toEqual([]);
  await as(ANA, saveWorkout('A'));
  for (const table of ['profiles', 'health_answers', 'workouts']) await expect(as(ANA, `select * from public.${table}`, 'aal1'), table).rejects.toThrow(/Code needed/);
  await expect(as(ANA, saveProfile('X'), 'aal1')).rejects.toThrow(/Code needed/);
  await expect(as(ANA, saveWorkout('X'), 'aal1')).rejects.toThrow(/Code needed/);
  for (const sql of ['delete_my_account()', 'reset_my_answers()', `send_message(gen_random_uuid(), 'X')`, 'read_answers()', 'new_messages()'])
    await expect(as(ANA, `select public.${sql}`, 'aal1'), sql).rejects.toThrow(/Code needed/);
  await as(ANA, 'select public.text_changes(), public.program_changes(), public.current_announcement()', 'aal1');
  expect((await as(ANA, 'select first_name from public.profiles')).rows).toEqual([{ first_name: 'Ana' }]);
});

it('asks nobody else for a code', async () => {
  await connectPhone(ANA);
  // Someone who started to connect a phone and gave up.
  await connectPhone(BESA, 'unverified');
  expect((await as(BESA, 'select first_name from public.profiles', 'aal1')).rows).toEqual([{ first_name: 'Besa' }]);
  await as(BESA, saveWorkout('A'), 'aal1');
  await as(BESA, 'select public.new_messages()', 'aal1');
  await as(BESA, 'select public.delete_my_account()', 'aal1');
});

it('lets the super admin turn off the second step of a member who lost their phone', async () => {
  await makeAdmin(ANA, 'admin');
  await connectPhone(BESA);
  expect((await call(ANA, `admin_member('${BESA}')`)).second_step).toBe(true);
  await expect(as(ANA, `select public.admin_remove_second_step('${BESA}')`)).rejects.toThrow(/Not allowed/);
  await db.exec(`update public.admins set role = 'super'`);
  await as(ANA, `select public.admin_remove_second_step('${BESA}')`);
  expect((await call(ANA, `admin_member('${BESA}')`)).second_step).toBe(false);
  expect((await call(ANA, 'admin_list_log()'))[0]).toMatchObject({ action: 'remove_second_step', member_id: BESA });
  await as(BESA, 'select * from public.profiles', 'aal1');
});

it('lets no admin function answer without a check', async () => {
  const { rows } = await db.query<{ proname: string; prosrc: string }>(`select proname, prosrc from pg_proc where proname like 'admin\\_%'`);
  expect(rows).toHaveLength(adminCalls.length);
  for (const f of rows) expect(f.prosrc, f.proname).toMatch(/begin\s+perform public\.require_admin\(/);
});

it('shows admins the members, but not their health answers or results', async () => {
  await makeAdmin(ANA, 'admin');
  await as(BESA, saveWorkout('A', '[{"name":"secret"}]'));
  await as(BESA, saveHealth(true));
  const { total, members } = await call(ANA, `admin_members('BESA@')`);
  expect(total).toBe(1);
  expect(members[0]).toMatchObject({ first_name: 'Besa', email: 'besa@example.com', workouts: 1, blocked: false, role: null });
  expect((await call(ANA, `admin_members('', null, 'unfinished')`)).total).toBe(0);
  expect((await call(ANA, `admin_members('%')`)).total).toBe(0);
  expect((await call(ANA, `admin_members('', null, 'all', 0, 1)`))).toMatchObject({ total: 2, members: [{}] });
  const member = await call(ANA, `admin_member('${BESA}')`);
  expect(member).toMatchObject({ profile: { first_name: 'Besa' }, workout_count: 1 });
  expect(JSON.stringify(member)).not.toMatch(/secret|chest_pain|needs_doctor|heart/);
  expect((await as(ANA, 'select user_id from public.health_answers')).rows).toEqual([{ user_id: ANA }]);
  expect(await call(ANA, 'admin_overview()')).toMatchObject({ members: 2, new_members: 2, with_profile: 2, goals: { fitness: 2 } });
  expect((await call(ANA, 'admin_overview()')).weeks).toHaveLength(8);
});

it('blocks and unblocks members, and writes it down', async () => {
  await makeAdmin(ANA, 'admin');
  await db.query(`insert into auth.sessions values ('${BESA}')`);
  await call(ANA, `admin_set_blocked('${BESA}', true)`);
  expect((await call(ANA, `admin_member('${BESA}')`)).blocked).toBe(true);
  expect((await db.query('select * from auth.sessions')).rows).toEqual([]);
  await call(ANA, `admin_set_blocked('${BESA}', false)`);
  expect((await call(ANA, `admin_member('${BESA}')`)).blocked).toBe(false);
  expect((await call(ANA, 'admin_list_log()')).slice(0, 2)).toMatchObject([
    { action: 'unblock', admin: 'ana@example.com', member: 'besa@example.com' }, { action: 'block' },
  ]);
});

it('keeps deleting members and choosing admins for the super admin', async () => {
  await makeAdmin(ANA, 'admin');
  await expect(as(ANA, `select public.admin_delete_member('${BESA}')`)).rejects.toThrow(/Not allowed/);
  await expect(as(ANA, `select public.admin_set_admin('${BESA}', true)`)).rejects.toThrow(/Not allowed/);
  await makeAdmin(BESA, 'super');
  await expect(as(ANA, `select public.admin_set_blocked('${BESA}', true)`)).rejects.toThrow(/can not be blocked/);
  await expect(as(BESA, `select public.admin_delete_member('${ANA}')`)).rejects.toThrow(/can not be deleted/);
  await call(BESA, `admin_set_admin('${ANA}', false)`);
  expect(await call(ANA, 'my_admin_role()')).toBeNull();
  await call(BESA, `admin_set_admin('${BESA}', false)`);
  expect(await call(BESA, 'my_admin_role()')).toBe('super');
  await call(BESA, `admin_delete_member('${ANA}')`);
  expect((await db.query('select id from auth.users')).rows).toEqual([{ id: BESA }]);
  expect((await call(BESA, 'admin_list_log()'))[0]).toMatchObject({ action: 'delete', member: null });
});

it('gives the admin role only to confirmed members, and takes it from a blocked one', async () => {
  await makeAdmin(ANA, 'super');
  await db.query(`update auth.users set email_confirmed_at = null where id = '${BESA}'`);
  await call(ANA, `admin_set_admin('${BESA}', true)`);
  expect(await call(BESA, 'my_admin_role()')).toBeNull();
  await db.query(`update auth.users set email_confirmed_at = now() where id = '${BESA}'`);
  await call(ANA, `admin_set_admin('${BESA}', true)`);
  expect(await call(BESA, 'my_admin_role()')).toBe('admin');
  await db.query(`update auth.users set banned_until = now() + interval '1 day' where id = '${BESA}'`);
  await expect(as(BESA, 'select public.admin_members()')).rejects.toThrow(/Not allowed/);
});

it('shows changed exercises to everyone, and the message only while it runs', async () => {
  await makeAdmin(ANA, 'admin');
  await call(ANA, saveExercise);
  expect((await as(null, 'select exercise_id, name, english, hidden from public.exercise_edits')).rows)
    .toEqual([{ exercise_id: 'squat', name: 'Ulje', english: null, hidden: true }]);
  const seen = (user: string) => call(user, 'current_announcement()');
  await call(ANA, `admin_save_announcement('Gëzuar', '', true, null)`);
  expect(await seen(BESA)).toBe('Gëzuar');
  await call(ANA, `admin_save_announcement('Gëzuar', '', true, '2020-01-01')`);
  expect(await seen(BESA)).toBeNull();
  expect(await call(ANA, 'admin_announcement()')).toEqual({ text: 'Gëzuar', english: '', active: true, ends_on: '2020-01-01' });
  await call(ANA, `admin_save_announcement('Gëzuar', '', false, null)`);
  expect(await seen(BESA)).toBeNull();
  await call(ANA, `admin_save_announcement('Gëzuar', '', true, null)`);
  expect(await call(BESA, 'current_announcement_english()')).toBeNull();
  await call(ANA, `admin_save_announcement('Gëzuar', ' Cheers ', true, null)`);
  expect(await call(BESA, 'current_announcement_english()')).toBe('Cheers');
  await expect(as(BESA, 'select * from public.announcement')).rejects.toThrow(/permission denied/);
  for (const name of ['current_announcement', 'current_announcement_english']) await expect(as(null, `select public.${name}()`)).rejects.toThrow(/permission denied/);
});

it('shows changed texts to everyone, and drops those that are as in the code again', async () => {
  await makeAdmin(ANA, 'admin');
  const save = (changes: Record<string, string>) =>
    call(ANA, `admin_save_texts('${JSON.stringify(Object.entries(changes).map(([original, albanian]) => ({ original, albanian })))}')`);
  const seen = async (user: string | null) => (await as(user, 'select public.text_changes() as result')).rows[0].result;
  expect(await seen(null)).toEqual({});
  expect(await save({ Ruaje: ' Ruje ', Mbyll: 'Mbylle', Anulo: 'Anulo' })).toBe(2);
  for (const user of [null, BESA]) expect(await seen(user)).toEqual({ Ruaje: 'Ruje', Mbyll: 'Mbylle' });
  expect(await save({ Ruaje: 'Ruje', Mbyll: 'Mbyll' })).toBe(1);
  expect(await save({ Ruaje: 'Ruje' })).toBe(0);
  expect(await save({ Ruaje: '' })).toBe(1);
  expect(await seen(null)).toEqual({});
  expect((await call(ANA, 'admin_list_log()')).map((row: any) => [row.action, row.amount]).slice(0, 3)).toEqual([['texts', 1], ['texts', 1], ['texts', 2]]);
  for (const user of [null, BESA]) await expect(as(user, 'select * from public.text_edits')).rejects.toThrow(/permission denied/);
});

it('approves many exercises at once and changes nothing else about them', async () => {
  await makeAdmin(ANA, 'admin');
  await call(ANA, saveExercise);
  const approve = (ids: string, approved: boolean) => call(ANA, `admin_approve_exercises('{${ids}}', ${approved})`);
  const approved = async () => (await as(null, 'select exercise_id from public.exercise_edits where approved order by 1')).rows.map((r: any) => r.exercise_id);
  expect(await approve('squat,plank,plank', true)).toBe(2);
  expect(await approve('squat,plank,lunge', true)).toBe(1);
  expect(await approved()).toEqual(['lunge', 'plank', 'squat']);
  expect((await as(null, `select name, hidden from public.exercise_edits where exercise_id = 'squat'`)).rows).toEqual([{ name: 'Ulje', hidden: true }]);
  expect(await approve('squat,lunge,row', false)).toBe(2);
  expect(await approve('squat', false)).toBe(0);
  expect(await approved()).toEqual(['plank']);
  expect((await call(ANA, 'admin_list_log()')).slice(0, 4)).toMatchObject([
    { action: 'unapprove', amount: 2 }, { action: 'approve', amount: 1 }, { action: 'approve', amount: 2 }, { action: 'exercise', exercise_id: 'squat', amount: null },
  ]);
  await expect(as(ANA, `select public.admin_approve_exercises('{no id}', true)`)).rejects.toThrow(/check constraint/);
});

it('puts every member in one group: trains, stopped or not started', async () => {
  await makeAdmin(ANA, 'admin');
  const emails = async (state: string) => (await call(ANA, `admin_members(state => '${state}')`)).members.map((m: any) => m.email);
  const groups = async () => [await emails('active'), await emails('stopped'), await emails('idle')];
  const trainOn = (user: string, day: string) => db.query(`update public.workouts set performed_on = public.local_today() - ${day} where user_id = '${user}'`);
  const besa = 'besa@example.com', ana = 'ana@example.com';
  expect(await groups()).toEqual([[], [], expect.arrayContaining([ana, besa])]);
  await as(BESA, saveWorkout('A'));
  await trainOn(BESA, '6');
  expect(await groups()).toEqual([[besa], [], [ana]]);
  await trainOn(BESA, '7');
  expect(await groups()).toEqual([[], [besa], [ana]]);
  await db.query(`insert into public.workouts (id, user_id, name, performed_on, exercises) values (gen_random_uuid(), '${ANA}', 'A', public.local_today() - 30, '[]')`);
  expect(await emails('stopped')).toEqual([besa, ana]);
  expect(JSON.stringify(await call(ANA, `admin_members(state => 'stopped')`))).not.toContain('first_by');
});

it('finds the members and workouts behind each number of the overview', async () => {
  await makeAdmin(ANA, 'admin');
  await db.query(`update auth.users set created_at = '2026-11-04T12:00:00Z' where id = '${BESA}'`);
  await db.query(`delete from public.profiles where user_id = '${ANA}'`);
  await as(BESA, saveWorkout('A', '[{"name":"secret"}]'));
  const members = async (args: string) => (await call(ANA, `admin_members(${args})`)).members.map((m: any) => m.email);
  const besa = ['besa@example.com'], ana = ['ana@example.com'];
  expect(await members(`state => 'new'`)).toEqual(ana);
  expect(await members(`state => 'finished'`)).toEqual(besa);
  expect(await members(`state => 'unfinished'`)).toEqual(ana);
  expect(await members(`joined_week => '2026-11-02'`)).toEqual(besa);
  expect(await members(`with_goal => 'fitness', in_place => 'home'`)).toEqual(besa);
  expect(await members(`in_place => 'gym'`)).toEqual([]);
  const found = await call(ANA, `admin_workouts('2026-12-24', '2026-12-24')`);
  expect(found).toMatchObject({ total: 1, workouts: [{ name: 'A', first_name: 'Besa', member_id: BESA, performed_on: '2026-12-24' }] });
  expect(JSON.stringify(found)).not.toContain('secret');
  expect((await call(ANA, `admin_workouts('2026-12-25')`)).total).toBe(0);
});

const propose = async (kind: string, change: object | null, source: string | null = null) => (await db.query<{ id: number }>(
  `insert into public.proposals (kind, title, reason, audience, origin, change, source_id) values ($1, 'T', 'R', 'A', 'O', $2, $3) returning id`, [kind, change && JSON.stringify(change), source])).rows[0].id;

it('keeps sources and their files for admins', async () => {
  await makeAdmin(ANA, 'admin');
  await call(ANA, `admin_add_source('note', ' Rest ', body => 'Rest longer')`);
  await call(ANA, `admin_add_source('link', 'Page', url => 'https://example.com')`);
  await expect(call(ANA, `admin_add_source('link', 'Page', url => 'javascript:alert(1)')`)).rejects.toThrow(/check constraint/);
  await expect(call(ANA, `admin_add_source('file', 'Book', body => 'X')`)).rejects.toThrow(/check constraint/);
  const { sources } = await call(ANA, 'admin_knowledge()');
  expect(sources).toHaveLength(2);
  const note = sources.find((s: { kind: string }) => s.kind === 'note');
  expect(note).toMatchObject({ title: 'Rest', body: 'Rest longer', read_at: null, proposals: 0 });

  const add = `insert into storage.objects (bucket_id, name) values ('knowledge', 'book.pdf')`;
  await as(ANA, add);
  for (const user of [BESA, null]) {
    await expect(as(user, add)).rejects.toThrow(/row-level security|permission denied/);
    expect((await as(user, 'select * from storage.objects').catch(() => ({ rows: [] }))).rows).toEqual([]);
  }
  expect((await as(ANA, 'select name from storage.objects')).rows).toEqual([{ name: 'book.pdf' }]);
  for (const table of ['knowledge_sources', 'proposals']) await expect(as(ANA, `select * from public.${table}`)).rejects.toThrow(/permission denied/);

  // A proposal outlives its source.
  const id = await propose('option', null, note.id);
  await call(ANA, `admin_delete_source('${note.id}')`);
  expect((await call(ANA, 'admin_knowledge()')).proposals).toMatchObject([{ id, source_id: null }]);
  await db.exec('delete from public.proposals; delete from public.knowledge_sources; delete from storage.objects');
});

it('changes programs only after the yes of the super admin, and takes it back', async () => {
  await makeAdmin(ANA, 'super');
  await makeAdmin(BESA, 'admin');
  const changes = () => call(BESA, 'program_changes()');
  const rule = await propose('rule', { rule: 'rest.strength', value: 180 });
  const exercise = await propose('exercise', { exercise: 'farmersWalk', beside: ['plank'] });
  const option = await propose('option', null);
  expect(await changes()).toEqual([]);
  await expect(call(BESA, `admin_decide_proposal(${rule}, 'approved')`)).rejects.toThrow(/Not allowed/);

  await call(ANA, `admin_decide_proposal(${rule}, 'approved', '150')`);
  await call(ANA, `admin_decide_proposal(${exercise}, 'approved', '9')`);
  await call(ANA, `admin_decide_proposal(${option}, 'approved')`);
  expect(await changes()).toEqual([
    { change: { rule: 'rest.strength', value: 150 }, active: true },
    { change: { exercise: 'farmersWalk', beside: ['plank'] }, active: true },
  ]);

  await call(ANA, `admin_decide_proposal(${rule}, 'open')`);
  await call(ANA, `admin_decide_proposal(${exercise}, 'open')`);
  expect(await changes()).toEqual([{ change: { exercise: 'farmersWalk', beside: ['plank'] }, active: false }]);

  await call(ANA, `admin_decide_proposal(${option}, 'commented', new_comment => ' Shorter ')`);
  await call(ANA, `admin_decide_proposal(${rule}, 'declined')`);
  const { proposals } = await call(ANA, 'admin_knowledge()');
  expect(proposals.map((p: { status: string; comment: string | null }) => [p.status, p.comment])).toEqual([['commented', 'Shorter'], ['open', null], ['declined', null]]);
  await expect(as(null, 'select public.program_changes()')).rejects.toThrow(/permission denied/);
  await db.exec('delete from public.proposals');
});

it('lets only the super admin start a reading, inside the monthly limit, and saves the result once', async () => {
  await makeAdmin(ANA, 'super');
  await makeAdmin(BESA, 'admin');
  await call(ANA, `admin_add_source('note', 'Rest', body => 'Rest longer')`);
  const state = async () => {
    const { sources: [source], proposals, spent } = await call(ANA, 'admin_knowledge()');
    return { id: source.id, read: source.read_at !== null, reading: source.reading, found: proposals.length, spent };
  };
  const { id, reading: none } = await state();
  expect(none).toBeNull();
  const start = (cost: number, user = ANA) => call(user, `admin_start_reading('${id}', ${cost})`);
  await expect(start(1, BESA)).rejects.toThrow(/Not allowed/);
  for (const cost of [80.01, 0, -5]) await expect(start(cost)).rejects.toThrow(/Monthly limit/);

  const first = await start(50);
  await expect(start(1)).rejects.toThrow(/one_at_a_time/);
  expect(await state()).toMatchObject({ read: false, reading: { finished: false, error: null }, spent: 50 });

  const finish = (reading: string, cost: number, problem: string | null, found: object[]) =>
    db.query('select public.finish_reading($1, $2, $3, $4)', [reading, cost, problem, JSON.stringify(found)]);
  const found = [
    { kind: 'rule', title: 'T', reason: 'R', audience: 'A', origin: 'O', change: { rule: 'rest.strength', value: 180 }, advice: 'yes', advice_why: 'W' },
    { kind: 'option', title: 'T', reason: 'R', audience: 'A', origin: 'O', change: null },
  ];
  await finish(first, 0, 'credit', []);
  expect(await state()).toMatchObject({ read: false, reading: { finished: true, error: 'credit' }, found: 0, spent: 0 });

  const second = await start(80);
  await finish(second, 1.25, null, found);
  await finish(second, 9, null, found);
  expect(await state()).toMatchObject({ read: true, reading: { finished: true, error: null }, found: 2, spent: 1.25 });
  expect((await call(ANA, 'admin_knowledge()')).proposals.map((p: { advice: string | null; advice_why: string | null }) => [p.advice, p.advice_why])).toEqual([[null, null], ['yes', 'W']]);

  // Last month doesn't count, and a deleted source still does.
  await call(ANA, `admin_delete_source('${id}')`);
  expect((await call(ANA, 'admin_knowledge()')).spent).toBe(1.25);
  await db.exec(`update public.knowledge_readings set started_at = now() - interval '32 days'`);
  expect((await call(ANA, 'admin_knowledge()')).spent).toBe(0);

  for (const user of [ANA, null])
    for (const sql of ['select * from public.knowledge_readings', `select public.finish_reading('${second}', 0, null, '[]')`]) await expect(as(user, sql)).rejects.toThrow(/permission denied/);
  await db.exec('delete from public.proposals; delete from public.knowledge_readings');
});

it('lets only the super admin have an accepted idea built, once at a time, until it is live', async () => {
  await makeAdmin(ANA, 'super');
  await makeAdmin(BESA, 'admin');
  const id = await propose('option', null);
  const rule = await propose('rule', { rule: 'rest.strength', value: 180 });
  const start = (user = ANA, idea = id) => call(user, `admin_start_build(${idea})`);
  const save = (values: string, user = ANA) => call(user, `admin_save_build(${id}, ${values})`);
  const now = async () => (await call(ANA, 'admin_knowledge()')).proposals.find((p: { id: number }) => p.id === id);
  const chat = 'https://claude.ai/code/session_1';

  expect(await start()).toBeNull();
  for (const proposal of [id, rule]) await call(ANA, `admin_decide_proposal(${proposal}, 'approved')`);
  await expect(start(BESA)).rejects.toThrow(/Not allowed/);
  await expect(save(`'live'`, BESA)).rejects.toThrow(/Not allowed/);
  expect(await start(ANA, rule)).toBeNull();
  // Nothing can be live that was never started.
  await save(`'live', pr => 7`);
  expect(await now()).toMatchObject({ built_at: null, build_pr: null });

  expect(await start()).toMatchObject({ id, title: 'T', reason: 'R', audience: 'A' });
  expect(await start()).toBeNull();
  await expect(save(`'started', 'https://example.com'`)).rejects.toThrow(/check constraint/);
  await save(`'started', '${chat}'`);
  await call(ANA, `admin_decide_proposal(${id}, 'open')`);
  expect(await now()).toMatchObject({ status: 'approved', build_url: chat });

  await save(`'stopped'`);
  expect(await now()).toMatchObject({ build_started_at: null, build_url: null });
  expect(await start()).toMatchObject({ id });
  await db.exec(`update public.proposals set build_started_at = now() - interval '7 hours' where id = ${id}`);
  expect(await start()).toMatchObject({ id });
  await save(`'ready', pr => 7`);
  await db.exec(`update public.proposals set build_started_at = now() - interval '7 hours' where id = ${id}`);
  expect(await start()).toBeNull();
  expect(await now()).toMatchObject({ build_pr: 7, built_at: null });
  await save(`'live', pr => 7`);
  expect((await now()).built_at).not.toBeNull();
  await save(`'stopped'`);
  expect((await now()).built_at).not.toBeNull();
  await db.exec('delete from public.proposals');
});

it('keeps several own programs private, with one in use at most, and resetting the answers only stops using it', async () => {
  const add = (name: string, days = '[]') => `insert into public.own_programs (name, days) values ('${name}', '${days}') returning id`;
  const idOf = async (user: string, sql: string) => ((await as(user, sql)).rows[0] as { id: string }).id;
  const all = 'select name, in_use, started_on::text from public.own_programs order by name';
  const use = (id: string | null, day = '2027-01-11') => `select public.use_own_program(${id ? `'${id}'` : 'null'}, '${day}')`;
  const a = await idOf(ANA, add('A', '[{"day": 0}]'));
  const b = await idOf(ANA, add('B'));
  await as(ANA, use(a));
  await as(ANA, use(b, '2027-01-12'));
  expect((await as(ANA, all)).rows).toEqual([{ name: 'A', in_use: false, started_on: '2027-01-11' }, { name: 'B', in_use: true, started_on: '2027-01-12' }]);
  // Going back does not begin the plan again.
  await as(ANA, use(a, '2027-02-01'));
  expect((await as(ANA, all)).rows).toEqual([{ name: 'A', in_use: true, started_on: '2027-01-11' }, { name: 'B', in_use: false, started_on: '2027-01-12' }]);
  await expect(as(ANA, `update public.own_programs set in_use = true where id = '${b}'`)).rejects.toThrow(/own_programs_one_in_use/);

  // Nobody reaches the programs of someone else.
  await expect(as(BESA, use(a))).rejects.toThrow(/No such program/);
  await as(BESA, `update public.own_programs set name = 'x'`);
  await as(BESA, 'delete from public.own_programs');
  await as(BESA, use(null));
  expect((await as(BESA, all)).rows).toEqual([]);
  expect((await as(ANA, all)).rows).toHaveLength(2);
  expect((await as(ANA, all)).rows[0]).toMatchObject({ in_use: true });

  await as(ANA, 'select public.reset_my_answers()');
  expect((await as(ANA, all)).rows.map((r) => (r as { in_use: boolean }).in_use)).toEqual([false, false]);
  await as(ANA, use(null));

  await expect(as(null, all)).rejects.toThrow(/permission denied/);
  await expect(as(null, use(null))).rejects.toThrow(/permission denied/);
  await expect(as(ANA, `insert into public.own_programs (user_id, days) values ('${BESA}', '[]')`)).rejects.toThrow(/permission denied/);
  await expect(as(BESA, add('C', '{}'))).rejects.toThrow(/check/);
  await expect(as(BESA, add('C', '[1,2,3,4,5,6,7,8]'))).rejects.toThrow(/check/);
  await expect(as(BESA, `insert into public.own_programs (days, plan) values ('[]', '[]')`)).rejects.toThrow(/check/);
  await expect(as(BESA, `insert into public.own_programs (days) select '[]'::jsonb from generate_series(1, 31)`)).rejects.toThrow(/Too many rows/);
  await as(ANA, 'delete from public.own_programs');
  expect((await as(ANA, all)).rows).toEqual([]);
});

it('keeps maxima, the competition and own exercises private', async () => {
  const mine = 'mine-00000000-0000-0000-0000-000000000001';
  const own = `insert into public.own_exercises (id, name, kind, tool, per_side, main, helping, hidden) values ('${mine}', 'Tërheqje', 'weight', 'dumbbell', false, '{upper-back}', '{}', false)
    on conflict (user_id, id) do update set id = excluded.id, name = excluded.name, hidden = true`;
  const write = [
    `insert into public.lift_maxes (exercise, kg) values ('bench', 82.5) on conflict (user_id, exercise) do update set exercise = excluded.exercise, kg = excluded.kg`,
    `insert into public.competitions (held_on, attempts) values ('2027-05-01', '{}') on conflict (user_id) do update set held_on = excluded.held_on, attempts = excluded.attempts`,
    own,
  ];
  const tables = ['lift_maxes', 'competitions', 'own_exercises'];
  for (const sql of write) { await as(ANA, sql); await as(ANA, sql); }
  // Two members may have an exercise with the same id.
  await as(BESA, own);
  await as(BESA, `update public.own_exercises set name = 'Tjetër'`);
  expect((await as(ANA, 'select name, hidden from public.own_exercises')).rows).toEqual([{ name: 'Tërheqje', hidden: true }]);
  for (const table of ['lift_maxes', 'competitions']) {
    expect((await as(BESA, `select * from public.${table}`)).rows).toEqual([]);
    await as(BESA, `delete from public.${table}`);
  }
  for (const table of tables) {
    expect((await as(ANA, `select * from public.${table}`)).rows).toHaveLength(1);
    await expect(as(null, `select * from public.${table}`)).rejects.toThrow(/permission denied/);
  }
  // Taking an exercise out only hides it.
  await expect(as(ANA, 'delete from public.own_exercises')).rejects.toThrow(/permission denied/);
  await expect(as(ANA, own.replace(mine, 'bench'))).rejects.toThrow(/check/);
  await expect(as(ANA, `insert into public.lift_maxes (user_id, exercise, kg) values ('${BESA}', 'bench', 50)`)).rejects.toThrow(/permission denied/);
  await expect(as(ANA, `insert into public.lift_maxes (exercise, kg) values ('squat', 0)`)).rejects.toThrow(/check/);
  await db.exec(tables.map((table) => `delete from public.${table};`).join(''));
});

it('takes sleep notes only after the member agrees, keeps them private, and deletes them with the consent', async () => {
  const NIGHT = '00000000-0000-0000-0000-000000000002';
  const night = (id: string, ended: string, kind = 'night') => `insert into public.sleep_notes (id, kind, started_at, ended_at, feeling, slow_start)
    values ('${id}', '${kind}', '2026-12-25T23:00', '${ended}', 'good', false)
    on conflict (id) do update set id = excluded.id, kind = excluded.kind, started_at = excluded.started_at, ended_at = excluded.ended_at, feeling = excluded.feeling, slow_start = excluded.slow_start`;
  const agree = (user: string) => `insert into public.sleep_consent (user_id) values ('${user}')`;
  const all = 'select woke_on::text, ended_at::text from public.sleep_notes';

  await expect(as(ANA, night(NIGHT, '2026-12-26T06:30'))).rejects.toThrow(/foreign key/);
  await expect(as(ANA, agree(BESA))).rejects.toThrow(/row-level security/);
  await as(ANA, agree(ANA));
  await as(BESA, agree(BESA));
  await as(ANA, night(NIGHT, '2026-12-26T06:30'));
  await as(ANA, night(NIGHT, '2026-12-26T07:00'));
  const saved = [{ woke_on: '2026-12-26', ended_at: '2026-12-26 07:00:00' }];
  expect((await as(ANA, all)).rows).toEqual(saved);

  // One night a day, and no impossible times.
  await expect(as(ANA, night(WORKOUT, '2026-12-26T08:00'))).rejects.toThrow(/unique/);
  await expect(as(ANA, night(WORKOUT, '2026-12-25T22:00', 'nap'))).rejects.toThrow(/check/);
  await expect(as(ANA, night(WORKOUT, '2026-12-27T00:00', 'nap'))).rejects.toThrow(/check/);

  // Others and visitors, and admins too, see and change nothing.
  await db.exec(`insert into public.admins (user_id, role) values ('${BESA}', 'super')`);
  await as(BESA, `update public.sleep_notes set feeling = 'bad'`);
  await as(BESA, 'delete from public.sleep_notes');
  await as(BESA, 'delete from public.sleep_consent');
  expect((await as(BESA, all)).rows).toEqual([]);
  await expect(as(null, all)).rejects.toThrow(/permission denied/);
  await expect(as(ANA, `update public.sleep_notes set user_id = '${BESA}'`)).rejects.toThrow(/permission denied/);
  expect((await as(ANA, all)).rows).toEqual(saved);

  // Starting the questions again keeps the notes. Taking back the consent deletes them.
  await as(ANA, 'select public.reset_my_answers()');
  expect((await as(ANA, all)).rows).toEqual(saved);
  await as(ANA, 'delete from public.sleep_consent');
  expect((await as(ANA, all)).rows).toEqual([]);
});

it('keeps weight notes private, and the newest one in the profile', async () => {
  const note = (day: string, kg: number) => `insert into public.weight_notes (noted_on, kg) values ('${day}', ${kg}) on conflict (user_id, noted_on) do update set noted_on = excluded.noted_on, kg = excluded.kg`;
  const all = 'select noted_on::text, kg::float from public.weight_notes order by noted_on';
  const current = async (user: string) => (await as(user, 'select weight_kg::float from public.profiles')).rows[0]?.weight_kg;

  // A weight from the questions is the first note, and an unchanged profile adds none.
  await as(ANA, 'update public.profiles set weight_kg = 74');
  await as(ANA, `update public.profiles set weight_kg = 74, first_name = 'Ana'`);
  expect((await as(ANA, 'select kg::float, noted_on = current_date as today from public.weight_notes')).rows).toEqual([{ kg: 74, today: true }]);

  // An older note does not replace the newest weight.
  await as(ANA, note('2020-01-06', 80));
  expect(await current(ANA)).toBe(74);
  await as(ANA, 'delete from public.weight_notes where noted_on = current_date');
  expect(await current(ANA)).toBe(80);
  await as(ANA, note('2020-01-06', 79.5));
  expect(await current(ANA)).toBe(79.5);
  expect((await as(ANA, all)).rows).toEqual([{ noted_on: '2020-01-06', kg: 79.5 }]);
  await expect(as(ANA, note('2020-01-07', 10))).rejects.toThrow(/check/);

  // Others and visitors, and admins too, see and change nothing.
  await db.exec(`insert into public.admins (user_id, role) values ('${BESA}', 'super')`);
  await as(BESA, 'update public.weight_notes set kg = 50');
  await as(BESA, 'delete from public.weight_notes');
  expect((await as(BESA, all)).rows).toEqual([]);
  await expect(as(null, all)).rejects.toThrow(/permission denied/);
  await expect(as(BESA, `insert into public.weight_notes (user_id, kg) values ('${ANA}', 50)`)).rejects.toThrow(/permission denied/);

  // Starting the questions again keeps the notes. Without notes the profile has no weight, and the account takes all of it along.
  await as(ANA, 'select public.reset_my_answers()');
  expect((await as(ANA, all)).rows).toHaveLength(1);
  await as(ANA, saveProfile('Ana'));
  await as(ANA, 'delete from public.weight_notes');
  expect(await current(ANA)).toBe(null);
  await as(ANA, note('2020-01-06', 80));
  await as(ANA, 'select public.delete_my_account()');
  expect((await db.query('select * from public.weight_notes')).rows).toEqual([]);
});

it('keeps the test at home private, and holds one result a day', async () => {
  const all = 'select taken_on::text, push_kind, push_count, chair_count, plank_seconds, waist_cm::float, pulse from public.fitness_tests order by taken_on';
  const save = (names: string, values: string) => `insert into public.fitness_tests (taken_on, ${names}) values ('2026-12-27', ${values}) on conflict (user_id, taken_on) do update set ${names.split(', ').map((n) => `${n} = excluded.${n}`).join(', ')}`;
  await as(ANA, save('push_kind, push_count, chair_count', `'knee', 16, 24`));
  // A second test on the same day adds to the first.
  await as(ANA, save('waist_cm', '78.5'));
  const saved = [{ taken_on: '2026-12-27', push_kind: 'knee', push_count: 16, chair_count: 24, plank_seconds: null, waist_cm: 78.5, pulse: null }];
  expect((await as(ANA, all)).rows).toEqual(saved);

  // An empty test, a number without its kind of push-up and impossible numbers are refused.
  for (const [names, values] of [['waist_cm', 'null'], ['push_count', '10'], ['push_kind, push_count', `'one arm', 3`], ['plank_seconds', '121'], ['pulse', '10']]) {
    await expect(as(BESA, `insert into public.fitness_tests (${names}) values (${values})`)).rejects.toThrow(/check/);
  }

  // Others and visitors, and admins too, see and change nothing.
  await db.exec(`insert into public.admins (user_id, role) values ('${BESA}', 'super')`);
  await as(BESA, 'update public.fitness_tests set pulse = 90');
  await as(BESA, 'delete from public.fitness_tests');
  expect((await as(BESA, all)).rows).toEqual([]);
  await expect(as(null, all)).rejects.toThrow(/permission denied/);
  await expect(as(BESA, `insert into public.fitness_tests (user_id, pulse) values ('${ANA}', 90)`)).rejects.toThrow(/permission denied/);

  // The profile keeps only a known push-up to start with.
  await as(ANA, `update public.profiles set push_start = 'knee'`);
  await expect(as(ANA, `update public.profiles set push_start = 'one arm'`)).rejects.toThrow(/check/);

  // Starting the questions again keeps the test. The account takes it along.
  await as(ANA, 'select public.reset_my_answers()');
  expect((await as(ANA, all)).rows).toEqual(saved);
  await as(ANA, 'select public.delete_my_account()');
  expect((await db.query('select * from public.fitness_tests')).rows).toEqual([]);
});

const M1 = '11111111-0000-4000-8000-000000000001';
const M2 = '11111111-0000-4000-8000-000000000002';
const M3 = '11111111-0000-4000-8000-000000000003';
const send = (id: string, text: string) => `select public.send_message('${id}', '${text}')`;
const readMessages = 'select id, user_id, from_team, body, read_at from public.messages order by created_at, id';

it('keeps messages between the member and the admins', async () => {
  await as(ANA, send(M1, ' Hi '));
  await as(ANA, send(M1, 'Hi'));
  expect((await as(ANA, readMessages)).rows).toEqual([{ id: M1, user_id: ANA, from_team: false, body: 'Hi', read_at: null }]);
  expect((await as(BESA, readMessages)).rows).toEqual([]);
  await as(BESA, `delete from public.messages`);
  expect((await db.query('select id from public.messages')).rows).toHaveLength(1);
  for (const sql of [readMessages, send(M2, 'X'), 'select public.read_answers()', 'select public.new_messages()']) await expect(as(null, sql)).rejects.toThrow(/permission denied/);
  for (const sql of [
    'select admin_id from public.messages', 'select * from public.messages', `update public.messages set body = 'X'`,
    `insert into public.messages (id, user_id, from_team, body) values ('${M2}', '${ANA}', true, 'X')`,
  ]) await expect(as(ANA, sql)).rejects.toThrow(/permission denied/);
  for (const text of ['  ', 'x'.repeat(2001)]) await expect(as(ANA, send(M2, text))).rejects.toThrow(/check constraint/);
});

it('lets admins answer, and shows each side what is new', async () => {
  await makeAdmin(BESA, 'admin');
  await as(ANA, send(M1, 'Question'));
  expect(await call(ANA, 'new_messages()')).toEqual({ answers: 0, members: 0 });
  expect(await call(BESA, 'new_messages()')).toEqual({ answers: 0, members: 1 });
  expect(await call(BESA, 'admin_conversations()')).toMatchObject({ total: 1, conversations: [{ member_id: ANA, first_name: 'Ana', email: 'ana@example.com', body: 'Question', from_team: false, is_new: true }] });
  expect(await call(BESA, `admin_conversation('${ANA}')`)).toMatchObject({ first_name: 'Ana', messages: [{ id: M1, body: 'Question' }] });
  expect(await call(BESA, 'new_messages()')).toEqual({ answers: 0, members: 0 });
  expect((await as(ANA, readMessages)).rows[0]).toMatchObject({ read_at: expect.any(Date) });

  await as(BESA, `select public.admin_answer('${ANA}', '${M2}', 'Answer')`);
  await as(BESA, `select public.admin_answer('${ANA}', '${M2}', 'Answer')`);
  expect((await db.query('select admin_id, action, member_id from public.admin_log where action = \'answer\'')).rows).toEqual([{ admin_id: BESA, action: 'answer', member_id: ANA }]);
  expect(await call(ANA, 'new_messages()')).toEqual({ answers: 1, members: 0 });
  expect((await as(ANA, readMessages)).rows).toMatchObject([{ id: M1 }, { id: M2, from_team: true, body: 'Answer' }]);
  await as(ANA, 'select public.read_answers()');
  expect(await call(ANA, 'new_messages()')).toEqual({ answers: 0, members: 0 });
  expect(JSON.stringify(await call(BESA, `admin_conversation('${ANA}')`))).not.toContain(BESA);
  expect(await call(BESA, `admin_conversation('${M3}')`)).toBeNull();

  await as(ANA, `delete from public.messages where user_id = '${ANA}'`);
  expect(await call(BESA, 'admin_conversations()')).toEqual({ total: 0, conversations: [] });
});

it('sends one email for each side until they open the conversation', async () => {
  const email = async (id: string, sender: string) => (await db.query<{ message_email: unknown }>(`select public.message_email('${id}', '${sender}')`)).rows[0].message_email;
  await makeAdmin(BESA, 'admin');
  await as(ANA, send(M1, 'First'));
  await as(ANA, send(M2, 'Second'));
  // Not for someone who did not write it, and never straight from the page.
  expect(await email(M1, BESA)).toBeNull();
  for (const sql of [`select public.message_email('${M1}', '${ANA}')`, `select public.message_email_failed('${M1}')`]) await expect(as(ANA, sql)).rejects.toThrow(/permission denied/);
  expect(await email(M1, ANA)).toEqual({ from_team: false, to: [{ email: 'besa@example.com', lang: 'sq' }] });
  expect(await email(M1, ANA)).toBeNull();
  expect(await email(M2, ANA)).toBeNull();
  await db.query(`select public.message_email_failed('${M1}')`);
  expect(await email(M2, ANA)).toMatchObject({ from_team: false });
  await call(BESA, `admin_conversation('${ANA}')`);
  await as(BESA, `select public.admin_answer('${ANA}', '${M3}', 'Answer')`);
  expect(await email(M3, ANA)).toBeNull();
  expect(await email(M3, BESA)).toEqual({ from_team: true, to: [{ email: 'ana@example.com', lang: 'sq' }] });
});

it('takes at most 5 messages a day from a member, also when they delete them', async () => {
  await db.query(`insert into public.message_times (user_id) select '${ANA}' from generate_series(1, 4)`);
  await as(ANA, send(M1, 'The 5th'));
  await expect(as(ANA, send(M2, 'One more'))).rejects.toMatchObject({ hint: 'too_many_messages' });
  await as(ANA, send(M1, 'The 5th'));
  await as(ANA, 'delete from public.messages');
  await expect(as(ANA, send(M2, 'One more'))).rejects.toMatchObject({ hint: 'too_many_messages' });
  await expect(as(ANA, 'delete from public.message_times')).rejects.toThrow(/permission denied/);
  await as(BESA, send(M3, 'Another member'));
  await db.query(`update public.message_times set sent_at = now() - interval '25 hours'`);
  await as(ANA, send(M2, 'The next day'));
});

it('lets admins stop the messages of one member, and allow them again', async () => {
  await makeAdmin(BESA, 'admin');
  const stop = (stopped: boolean) => `select public.admin_stop_messages('${ANA}', ${stopped})`;
  const mine = 'select user_id from public.message_stops';
  await as(ANA, send(M1, 'Annoying'));
  await expect(as(ANA, stop(false))).rejects.toThrow(/Not allowed/);
  await expect(as(BESA, stop(true), 'aal1')).rejects.toThrow(/Not allowed/);
  await expect(as(null, stop(true))).rejects.toThrow(/permission denied/);
  expect(await call(BESA, `admin_conversation('${ANA}')`)).toMatchObject({ stopped: false });

  await as(BESA, stop(true));
  await as(BESA, stop(true));
  await expect(as(ANA, send(M2, 'More'))).rejects.toMatchObject({ hint: 'messages_stopped' });
  expect(await call(BESA, `admin_conversation('${ANA}')`)).toMatchObject({ stopped: true });
  expect(await call(BESA, 'admin_conversations()')).toMatchObject({ conversations: [{ member_id: ANA, stopped: true }] });
  expect((await as(ANA, mine)).rows).toEqual([{ user_id: ANA }]);
  expect((await as(BESA, mine)).rows).toEqual([]);
  // The member can't undo it, also not by deleting the conversation. The rest of the account works, and so do answers.
  await as(ANA, 'delete from public.messages');
  await expect(as(ANA, 'delete from public.message_stops')).rejects.toThrow(/permission denied/);
  await expect(as(ANA, send(M2, 'More'))).rejects.toMatchObject({ hint: 'messages_stopped' });
  await as(ANA, saveWorkout('A'));
  await as(BESA, `select public.admin_answer('${ANA}', '${M3}', 'Answer')`);
  await as(BESA, send('11111111-0000-4000-8000-000000000004', 'Another member'));

  await as(BESA, stop(false));
  await as(BESA, stop(false));
  await as(ANA, send(M2, 'Sorry'));
  expect((await db.query(`select action from public.admin_log where action like '%_messages' order by id`)).rows).toEqual([{ action: 'stop_messages' }, { action: 'allow_messages' }]);
});

it('takes no messages from a blocked member', async () => {
  await db.query(`update auth.users set banned_until = now() + interval '1 day' where id = '${ANA}'`);
  await expect(as(ANA, send(M1, 'Hi'))).rejects.toThrow(/Not allowed/);
});

it('lets no member fill the database', async () => {
  // Written past the limits, because counting for every row makes this many slow.
  await db.exec(`set session_replication_role = replica;
    insert into public.weight_notes (user_id, noted_on, kg) select '${ANA}', '2000-01-01'::date + n, 80 from generate_series(1, 4999) n;
    insert into public.workouts (id, user_id, name, performed_on, exercises)
      select gen_random_uuid(), '${ANA}', 'X', '2026-12-24', (select jsonb_agg(md5(w::text || i::text)) from generate_series(1, 1100) i) from generate_series(1, 900) w;
    set session_replication_role = origin;`);
  const note = (day: string) => `insert into public.weight_notes (noted_on, kg) values ('${day}', 80)`;
  await as(ANA, note('2026-12-01'));
  await expect(as(ANA, note('2026-12-02'))).rejects.toThrow(/Too many rows/);
  await as(BESA, note('2026-12-02'));
  const full = JSON.stringify(Array.from({ length: 49 }, () => 'x'.repeat(1000)));
  await expect(as(ANA, saveWorkout('A', full))).rejects.toThrow(/Too much data/);
  await as(BESA, saveWorkout('A', full));
});

it('deletes the messages with the account', async () => {
  await as(ANA, send(M1, 'Hi'));
  await as(ANA, 'select public.delete_my_account()');
  expect((await db.query('select id from public.messages')).rows).toEqual([]);
});

it('takes measurements only after the member agrees, keeps them private, and deletes them with the consent', async () => {
  const save = (cm: number, part = 'waist') => `insert into public.measurements (part, measured_on, cm) values ('${part}', '2026-12-28', ${cm})
    on conflict (user_id, part, measured_on) do update set part = excluded.part, measured_on = excluded.measured_on, cm = excluded.cm`;
  const agree = (user: string) => `insert into public.measurement_consent (user_id) values ('${user}')`;
  const all = 'select part, cm::float from public.measurements order by part';
  await expect(as(ANA, save(82))).rejects.toThrow(/foreign key/);
  await expect(as(BESA, agree(ANA))).rejects.toThrow(/row-level security/);
  await as(ANA, agree(ANA));
  await as(ANA, save(82));
  await as(ANA, save(81.5));
  await as(ANA, save(98, 'hips'));
  expect((await as(ANA, all)).rows).toEqual([{ part: 'hips', cm: 98 }, { part: 'waist', cm: 81.5 }]);
  for (const wrong of [save(5), save(300), save(40, 'nose')]) await expect(as(ANA, wrong)).rejects.toThrow(/check/);

  expect((await as(BESA, all)).rows).toEqual([]);
  await as(BESA, 'update public.measurements set cm = 60');
  await as(BESA, 'delete from public.measurements');
  await as(BESA, 'delete from public.measurement_consent');
  expect((await as(ANA, all)).rows).toHaveLength(2);
  await expect(as(ANA, `update public.measurements set user_id = '${BESA}'`)).rejects.toThrow(/permission denied/);
  await expect(as(null, all)).rejects.toThrow(/permission denied/);

  await as(ANA, 'delete from public.measurement_consent');
  expect((await db.query('select * from public.measurements')).rows).toEqual([]);

  await as(ANA, agree(ANA));
  await as(ANA, save(82));
  await as(ANA, 'select public.delete_my_account()');
  expect((await db.query('select * from public.measurement_consent')).rows).toEqual([]);
});

const WATCH = '00000000-0000-0000-0000-0000000000c1';
const saveWatch = (heart = '{90,null,110}') => `
  insert into public.watch_workouts (id, workout_id, started_at, ended_at, source, meters, steps, kcal, heart)
  values ('${WATCH}', '${WORKOUT}', '2026-12-24 08:40+01', '2026-12-24 09:06+01', 'com.example', 1750, 2310, 176, '${heart}')`;
const agreeToWatch = (id: string) => as(id, `insert into public.watch_consent (user_id) values ('${id}')`);

it('takes nothing from a watch before the member agrees, and keeps it private', async () => {
  await as(ANA, saveWorkout('A'));
  await expect(as(ANA, saveWatch())).rejects.toThrow(/foreign key/);
  await expect(as(ANA, `insert into public.watch_consent (user_id) values ('${BESA}')`)).rejects.toThrow(/row-level security/);
  await agreeToWatch(ANA);
  await as(ANA, saveWatch());
  await expect(as(ANA, saveWatch().replace(WATCH, BESA))).rejects.toThrow(/duplicate key/);
  await expect(as(ANA, `update public.watch_workouts set heart = '{300}'`)).rejects.toThrow(/check constraint/);
  expect((await as(BESA, 'select * from public.watch_workouts')).rows).toEqual([]);
  // Nobody can hang their watch on the workout of someone else.
  await agreeToWatch(BESA);
  await expect(as(BESA, saveWatch().replace(WATCH, BESA))).rejects.toThrow(/foreign key/);
  await expect(as(null, 'select * from public.watch_workouts')).rejects.toThrow(/permission denied/);
});

it('remembers that a watch workout was deleted, without its measurements', async () => {
  await as(ANA, saveWorkout('A'));
  await agreeToWatch(ANA);
  await as(ANA, saveWatch());
  await as(ANA, `delete from public.workouts where id = '${WORKOUT}'`);
  expect((await as(ANA, 'select workout_id, meters, steps, kcal, heart from public.watch_workouts')).rows).toEqual([{ workout_id: null, meters: null, steps: null, kcal: null, heart: null }]);
});

it('deletes what the watch measured with the consent, and leaves the calendar', async () => {
  await as(ANA, saveWorkout('A'));
  await agreeToWatch(ANA);
  await as(ANA, saveWatch());
  await as(ANA, 'delete from public.watch_consent');
  expect((await db.query('select id from public.watch_workouts')).rows).toEqual([]);
  expect((await as(ANA, 'select name from public.workouts')).rows).toEqual([{ name: 'A' }]);
  await agreeToWatch(ANA);
  await as(ANA, saveWatch());
  await as(ANA, 'select public.delete_my_account()');
  expect((await db.query('select id from public.watch_workouts')).rows).toEqual([]);
});
