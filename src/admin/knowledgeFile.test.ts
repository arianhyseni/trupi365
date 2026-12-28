import { afterEach, expect, it } from 'vitest';
import { knowledge as english } from '../data/knowledge/en';
import { knowledge as albanian } from '../data/knowledge/sq';
import { applyChanges } from '../lib/programChanges';
import type { Proposal, Source } from './data';
import { approvedProposals, knowledgeJson, knowledgePage } from './knowledgeFile';

afterEach(() => applyChanges([]));

const base = { reason: 'Arsyeja', audience: 'Të gjithë', origin: 'Libri, f. 12', source_id: null, status: 'approved', comment: null, decided_at: '2026-12-25T10:00:00Z', advice: null, advice_why: null, built_at: null } as const;
const rule = (id: number, value: number, more: Partial<Proposal> = {}) => ({ ...base, id, title: `Rregulli ${id}`, kind: 'rule', change: { rule: 'cardio.start', value }, ...more }) as Proposal;
const option = (id: number, more: Partial<Proposal> = {}) => ({ ...base, id, title: `Ideja ${id}`, kind: 'option', change: null, ...more }) as Proposal;
const today = '2026-12-28';

it('says what has become of each approved proposal, and leaves out the rest', () => {
  const all = [
    rule(1, 70, { decided_at: '2026-12-26T10:00:00Z' }), rule(2, 80), rule(3, 5000, { decided_at: '2026-12-27T10:00:00Z' }), rule(4, 90, { status: 'declined' }),
    option(5), option(6, { built_at: '2026-12-26T10:00:00Z' }), option(7, { status: 'open' }), option(8, { status: 'commented' }),
  ];
  expect(approvedProposals(all).map(({ proposal, state }) => [proposal.id, state])).toEqual([[1, 'inUse'], [2, 'replaced'], [3, 'broken'], [5, 'notBuilt'], [6, 'built']]);
});

it('writes the numbers that count now, in the rules and in the data', () => {
  const change = { rule: 'cardio.start', value: 75 };
  applyChanges([{ change, active: true }]);
  const input = { proposals: [rule(1, 75)], sources: [], today };
  expect(knowledgePage(input)).toContain('75 minuta ecje në javën e parë');
  const file = JSON.parse(knowledgeJson(input));
  expect(file.numbers.cardio.start).toBe(75);
  expect(file.changeable_numbers.find((n: { id: string }) => n.id === 'cardio.start').value).toBe(75);
  expect(file.approved_proposals[0]).toMatchObject({ number: 1, reason: 'Arsyeja', origin: 'Libri, f. 12', change, state: 'inUse' });
});

it('never runs what someone typed, and never carries the text of a note', () => {
  const sources = [
    { id: 'a', kind: 'link', title: '<b>x</b>', url: 'https://example.com/?a="b', body: null },
    { id: 'b', kind: 'note', title: 'Shënim', url: null, body: 'tekst privat' },
  ] as Source[];
  const input = { proposals: [option(1, { title: '<script>alert(1)</script>', source_id: 'a' }), option(2, { source_id: 'b' })], sources, today };
  const page = knowledgePage(input);
  expect(page).not.toMatch(/<script|<b>x/);
  expect(page).toContain('href="https://example.com/?a=&quot;b"');
  expect(page + knowledgeJson(input)).not.toContain('tekst privat');
});

it('leaves out swimming, which is hidden on the site, and has every value filled in', () => {
  const input = { proposals: [], sources: [], today };
  const file = JSON.parse(knowledgeJson(input));
  expect(file.numbers.fitness.weightDoses.swim ?? file.numbers.fitness.weeklySets.swim).toBeUndefined();
  expect(knowledgePage(input)).not.toMatch(/undefined|NaN|\[object|\{\w+\}<\//);
});

it('has the same rules in both languages', () => {
  const keys = (all: ReturnType<typeof albanian>) => Object.entries(all.sections).map(([id, { rules }]) => [id, Object.keys(rules)]);
  expect(keys(english())).toEqual(keys(albanian()));
  expect(JSON.stringify(english())).not.toMatch(/[ëç]/i);
  const numbers = (text: string) => (text.match(/\d+/g) ?? []).sort();
  const [en, sq] = [english().sections, albanian().sections] as unknown as Record<string, { rules: Record<string, string> }>[];
  for (const [id, { rules }] of Object.entries(sq)) for (const [key, text] of Object.entries(rules)) expect(numbers(en[id].rules[key]), `${id}.${key}`).toEqual(numbers(text));
});
