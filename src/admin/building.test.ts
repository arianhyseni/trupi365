import { expect, it, vi } from 'vitest';

vi.mock('../account/supabase', () => ({ supabase: { storage: { from: () => ({}) } } }));
const { changeOf, isStuck, stepOf } = await import('./building');

const idea = { id: 2, build_started_at: '2026-12-28T10:00:00.5+00:00', build_pr: null as number | null, built_at: null };
const pull = (number: number, more = {}) => ({
  number, state: 'open' as const, merged_at: null, created_at: '2026-12-28T11:00:00Z', body: 'Text\n<!-- trupi365-idea: 2 -->', head: { repo: { full_name: 'arianhyseni/trupi365' } }, ...more,
});
const closed = { state: 'closed' as const };
const merged = { ...closed, merged_at: '2026-12-28T12:00:00Z' };

it('follows an idea from its pull request to the live site', () => {
  expect(changeOf(idea, [])).toBeNull();
  expect(changeOf(idea, [pull(7)])).toEqual({ step: 'ready', pr: 7 });
  expect(changeOf({ ...idea, build_pr: 7 }, [pull(7)])).toBeNull();
  expect(changeOf({ ...idea, build_pr: 7 }, [pull(7, merged)])).toEqual({ step: 'live', pr: 7 });
  expect(changeOf({ ...idea, build_pr: 7 }, [pull(8), pull(7, closed)])).toEqual({ step: 'ready', pr: 8 });
});

it('lets an idea wait again when its pull request was closed', () => {
  expect(changeOf({ ...idea, build_pr: 7 }, [pull(7, closed)])).toEqual({ step: 'stopped', pr: 7 });
  expect(changeOf(idea, [pull(7, closed)])).toBeNull();
});

it('looks only at new pull requests of our own repository, with exactly this number', () => {
  for (const more of [{ head: { repo: { full_name: 'someone/trupi365' } } }, { head: { repo: null } }, { body: '<!-- trupi365-idea: 28 -->' }, { body: null }, { created_at: '2026-12-28T09:59:00Z' }])
    expect(changeOf(idea, [pull(7, { ...merged, ...more })])).toBeNull();
});

it('offers a build again only after six hours without anything to look at', () => {
  const at = (hours: number) => Date.parse('2026-12-28T10:00:00Z') + hours * 3_600_000;
  expect(stepOf(idea)).toBe('building');
  expect([isStuck(idea, at(5)), isStuck(idea, at(7)), isStuck({ ...idea, build_pr: 7 }, at(7))]).toEqual([false, true, false]);
});
