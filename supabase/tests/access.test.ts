import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, expect, it } from 'vitest';

// Runs the real migrations in an in-memory Postgres, with a small stand-in for Supabase's auth schema.
const ANA = '00000000-0000-0000-0000-00000000000a';
const BESA = '00000000-0000-0000-0000-00000000000b';
const migrations = new URL('../migrations/', import.meta.url);

const db = new PGlite();

/** Runs SQL the way Supabase does for a request: as a role, with the user's id. */
async function as(user: string | null, sql: string) {
  return db.transaction(async (tx) => {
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
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated;`);
  for (const file of readdirSync(migrations).sort()) await db.exec(readFileSync(new URL(file, migrations), 'utf8'));
});

beforeEach(async () => {
  await db.exec(`delete from auth.users; insert into auth.users values ('${ANA}'), ('${BESA}')`);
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

it('does not let members confirm for others', async () => {
  await as(ANA, `update public.health_answers set doctor_agreed = true where user_id = '${BESA}'`);
  expect((await as(BESA, 'select doctor_agreed from public.health_answers')).rows).toEqual([{ doctor_agreed: false }]);
});

it('rejects values that the forms do not offer', async () => {
  for (const change of [`goal = 'x'`, `sport = 'x'`, `days_per_week = 7`, `height_cm = 17`, `weight_kg = 685`, `equipment = '{barbell}'`, `first_name = '  '`])
    await expect(as(ANA, `update public.profiles set ${change}`)).rejects.toThrow(/check constraint/);
});

it('deletes the account with all its data, and only that account', async () => {
  await as(ANA, saveWorkout('A'));
  await as(ANA, 'select public.delete_my_account()');
  expect((await db.query('select id from public.workouts')).rows).toEqual([]);
  expect((await db.query('select id from auth.users')).rows).toEqual([{ id: BESA }]);
  for (const table of ['profiles', 'health_answers'])
    expect((await db.query(`select user_id from public.${table}`)).rows).toEqual([{ user_id: BESA }]);
});
