import { equipmentOptions, goals, healthQuestions, labelOf, levels, soreAreas, type Goal, type Level, type Minutes } from '../account/options';
import { classParts, combinationCount, floorExercises, highSteps, lowSteps, speeds } from '../data/aerobicsProgram';
import {
  added, bigMuscles, bodyReps, cardio, changingSlots, coolDownMinutes, equals, harderVersion, holdSeconds, lightReps, lighter, notAfterBirth, notForSeniors, perSideReps, programExercises, seniorRest,
  setsByLevel, slotChoices, warmUpMinutes, weeklySets, weightDoses, weightSteps, type ProgramExercise, type ProgramExerciseId, type Range,
} from '../data/fitnessProgram';
import { alcohol, eatLess, eatOften } from '../data/foods';
import { functionalParts, roundRests, roundSlots, strengthSlots } from '../data/functionalProgram';
import { MOVE_SECONDS, efforts, hiitParts, jumpRows, moves, rows, workSeconds, type Move } from '../data/hiitProgram';
import { knowledge as inEnglish } from '../data/knowledge/en';
import { knowledge as inAlbanian } from '../data/knowledge/sq';
import { muscleNames, type Muscle } from '../data/muscles';
import { workoutName } from '../data/plans';
import { programRules, ruleText } from '../data/programRules';
import { splitOf, splits, suggestions, type SplitId } from '../data/splits';
import { chairLimits, plankLimits, pushLimits, seniorChair } from '../data/startTest';
import { lang } from '../i18n';
import type { InBothLanguages } from '../i18n/content';
import { formatDate } from '../lib/date';
import { problemOf } from '../lib/programChanges';
import { sleepRules } from '../lib/sleep';
import type { Proposal, Source } from './data';

/** The shape of the file for other sites. Goes up when a site that reads it has to change. */
const VERSION = 1;

const knowledge = lang === 'en' ? inEnglish : inAlbanian;
const { sources, words } = knowledge();
type SectionId = keyof ReturnType<typeof knowledge>['sections'];

export type ProposalState = 'inUse' | 'replaced' | 'built' | 'notBuilt' | 'broken';

/** The approved proposals by their number, and what has become of each. For one rule, the last yes counts, as in lib/programChanges.ts. */
export function approvedProposals(all: Proposal[]): { proposal: Proposal; state: ProposalState }[] {
  const approved = all.filter((p) => p.status === 'approved');
  const last = new Map<string, Proposal>();
  for (const p of [...approved].sort((a, b) => (a.decided_at ?? '').localeCompare(b.decided_at ?? '') || a.id - b.id)) {
    if (p.kind === 'rule' && !problemOf(p.change)) last.set(p.change.rule, p);
  }
  const stateOf = (p: Proposal): ProposalState => {
    if (p.kind === 'option') return p.built_at ? 'built' : 'notBuilt';
    if (problemOf(p.change)) return 'broken';
    return p.kind === 'exercise' || last.get(p.change.rule) === p ? 'inUse' : 'replaced';
  };
  return approved.sort((a, b) => a.id - b.id).map((proposal) => ({ proposal, state: stateOf(proposal) }));
}

interface Input { proposals: Proposal[]; sources: Source[]; /** yyyy-mm-dd */ today: string }

const range = (value: Range) => value.join('–');
const goalRows = goals.filter((g) => g.value !== 'swim');
const minutes = Object.keys(hiitParts).map(Number) as Minutes[];
const exercises = Object.entries(programExercises) as [ProgramExerciseId, ProgramExercise & InBothLanguages][];
const splitIds = (Object.keys(splits) as SplitId[]).filter((id) => !splitOf(id).hidden);
const setsOf = (level: Level, goal: Goal) => weeklySets[level === 'beginner' ? 'beginner' : goal === 'muscle' && level === 'advanced' ? 'muscleAdvanced' : goal];

interface Table { title: string; head: string[]; rows: (string | number)[][] }

const seconds = (n: number) => `${n}\u00a0s`;

/** The numbers of a section, read when the file is made, because approved proposals change them. */
const tables = (): Partial<Record<SectionId, Table[]>> => ({
  fitness: [
    {
      title: words.doses, head: [words.goal, words.reps, words.rest, words.weekSets],
      rows: [
        [words.anyGoal, range(weightDoses.beginner.reps), seconds(weightDoses.beginner.rest), weeklySets.beginner],
        ...goalRows.map(({ value, label }) => {
          const [middle, advanced] = [setsOf('middle', value), setsOf('advanced', value)];
          return [label, range(weightDoses[value].reps), seconds(weightDoses[value].rest), middle === advanced ? middle : `${middle}–${advanced}`];
        }),
      ],
    },
    { title: words.withoutWeights, head: [words.level, words.reps, words.holds], rows: levels.map(({ value, label }) => [label, range(bodyReps[value]), seconds(holdSeconds[value])]) },
  ],
  week: [{ title: words.splits, head: [words.split, words.days, words.from, words.about], rows: splitIds.map((id) => { const { name, weeks, from, info } = splitOf(id); return [name, Object.keys(weeks).join(', '), labelOf(levels, from ?? 'beginner'), info]; }) }],
  hiit: [
    { title: words.times, head: [words.level, words.work, words.rest, words.effort], rows: levels.map(({ value, label }) => { const [least, most] = workSeconds[value]; const both = (a: number, b: number) => (a === b ? seconds(a) : `${a}–${seconds(b)}`); return [label, both(least, most), both(MOVE_SECONDS - most, MOVE_SECONDS - least), efforts[value]]; }) },
    { title: words.classes, head: [words.minutes, words.warmUp, words.rounds, words.floor, words.coolDown], rows: minutes.map((m) => { const p = hiitParts[m]; return [m, p.warmUp, p.rounds, p.floor, p.coolDown]; }) },
  ],
  aerobics: [
    { title: words.classes, head: [words.minutes, words.warmUp, words.aerobics, words.floor, words.coolDown], rows: minutes.map((m) => { const p = classParts[m]; return [m, p.warmUp, p.aerobics, p.floor, p.coolDown]; }) },
    { title: words.speeds, head: [words.level, words.beats, words.combinations], rows: [...levels.map(({ value, label }) => [label, range(speeds[value]), combinationCount[value]]), [words.from65, range(speeds.senior), ''], ['Hi-Lo', range(speeds.hiLo), '']] },
  ],
  functional: [
    { title: words.classes, head: [words.minutes, words.warmUp, words.strength, words.circuit, words.coolDown], rows: minutes.map((m) => { const p = functionalParts[m]; return [m, p.warmUp, p.strength, p.circuit, p.coolDown]; }) },
    { title: words.rest, head: [words.level, words.rest], rows: [...levels.map(({ value, label }) => [label, seconds(roundRests[value])]), [words.from65, seconds(roundRests.senior)]] },
  ],
  food: [{ title: words.foods, head: ['', words.about], rows: [[words.eatOften, eatOften], [words.eatLess, [...eatLess, alcohol]]].flatMap(([when, foods]) => (foods as typeof eatOften).map(({ name, examples }) => [`${when as string}: ${name}`, examples ?? ''])) }],
});

/** A link that someone typed is only a link when it can't run anything. */
const sourceOf = ({ source_id }: Proposal, all: Source[]) => {
  const source = all.find((s) => s.id === source_id);
  return source && { title: source.title, ...(source.url && /^https?:\/\//.test(source.url) && { url: source.url }) };
};

/** Everything as data, for another site or as a backup. Ids stay the same in both languages, texts are in the language of the page. */
export function knowledgeJson({ proposals, sources: fromTrainer, today }: Input): string {
  const nameAndHow = ({ name, how }: Pick<Move, 'name' | 'how'>) => ({ name, how });
  const { swim: _swim, ...doses } = weightDoses;
  const { swim: _swimSets, ...weekSets } = weeklySets;
  return JSON.stringify({
    format: 'trupi365-knowledge', version: VERSION, language: lang, saved_on: today, note: words.own,
    rules: Object.entries(knowledge().sections).map(([id, { title, rules }]) => ({ id, title, rules: Object.entries(rules).map(([rule, text]) => ({ id: rule, text })) })),
    changeable_numbers: Object.entries(programRules).map(([id, rule]) => ({ id, label: rule.label, unit: rule.unit || null, value: rule.read(), min: rule.min, max: rule.max })),
    numbers: {
      fitness: {
        weightDoses: doses, bodyReps, perSideReps, lightReps, holdSeconds, seniorRest, setsByLevel, weeklySets: weekSets, bigMuscles, weightSteps, weightLeft: lighter, warmUpMinutes, coolDownMinutes,
      },
      cardio,
      hiit: { workSeconds, moveSeconds: MOVE_SECONDS, efforts, parts: hiitParts },
      aerobics: { parts: classParts, beatsPerMinute: speeds, combinations: combinationCount },
      functional: { parts: functionalParts, restSeconds: roundRests, strength: strengthSlots, round: roundSlots },
      startingTest: { pushUps: pushLimits, chairStands: chairLimits, chairStandsFrom65: seniorChair, plankSeconds: plankLimits },
      sleep: sleepRules,
    },
    names: {
      goals: goalRows, levels, equipment: equipmentOptions, painfulAreas: soreAreas, healthQuestions, muscles: muscleNames,
    },
    exercises: exercises.map(([id, e]) => ({
      id, albanian: e.albanian, english: e.english, main: e.main, helping: e.helping, load: e.load, needs: e.needs ?? [], from_level: e.from ?? 'beginner', left_out_with_pain: e.avoid,
      per_side: e.perSide ?? false, barbell: e.barbell ?? false, reps: e.reps ?? null, not_after_birth: notAfterBirth.includes(id) || (e.barbell ?? false), not_from_65: notForSeniors.includes(id),
    })),
    choosing: { slots: slotChoices, equallyGood: equals, addedByProposals: added, harderVersion, changeEvery8Weeks: changingSlots },
    splits: splitIds.map((id) => {
      const { name, info, weeks, from, needs, minutes: least, walking } = splitOf(id);
      return {
        id, name, about: info, from_level: from ?? 'beginner', needs: needs ?? null, least_minutes: least ?? null, walking: walking ?? false,
        weeks: Object.entries(weeks).map(([days, workouts]) => ({ days: Number(days), workouts: workouts.map((w) => ({ name: workoutName(w.name), slots: w.slots, dose: w.dose ?? null, main: w.main ?? null })) })),
      };
    }),
    suggested_splits: suggestions,
    hiit_moves: { rounds: rows, jumps: jumpRows, moves: Object.entries(moves as Record<string, Move>).map(([id, m]) => ({ id, ...nameAndHow(m), main: m.main, helping: m.helping, left_out_with_pain: m.avoid, not_from_65: m.notForSeniors ?? false, not_after_birth: m.notAfterBirth ?? false })) },
    aerobics_steps: { low: Object.entries(lowSteps).map(([id, s]) => ({ id, ...s })), high: Object.entries(highSteps).map(([id, s]) => ({ id, ...s })), floor: floorExercises },
    foods: { often: eatOften.map(({ icon: _, ...food }) => food), less: [...eatLess, alcohol].map(({ icon: _, ...food }) => food) },
    approved_proposals: approvedProposals(proposals).map(({ proposal: p, state }) => ({
      number: p.id, kind: p.kind, title: p.title, reason: p.reason, audience: p.audience, origin: p.origin, source: sourceOf(p, fromTrainer) ?? null, change: p.change, state, decided_on: p.decided_at?.slice(0, 10) ?? null,
    })),
    sources: { guidelines: sources.guidelines.map(([name, url]) => ({ name, url })), books: sources.books, without_source: sources.own },
  }, null, 2);
}

const marks: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const safe = (text: string | number) => String(text).replace(/[&<>"']/g, (mark) => marks[mark]);
const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
const link = (name: string, url: string) => `<a href="${safe(url)}">${safe(name)}</a>`;
const table = ({ title, head, rows: lines }: Table) => `<h3>${safe(title)}</h3><div class="wide"><table><thead><tr>${head.map((h) => `<th>${safe(h)}</th>`).join('')}</tr></thead><tbody>${lines
  .map((line) => `<tr>${line.map((cell) => `<td>${safe(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const css = `
:root{color-scheme:light}*{box-sizing:border-box}
body{margin:0 auto;max-width:900px;padding:40px 24px 80px;background:#fff;color:#1c1f24;font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere}
h1{margin:0 0 8px;font-size:32px;line-height:1.15}h2{margin:44px 0 10px;padding-top:14px;border-top:3px solid #d9570a;font-size:24px;line-height:1.25}h3{margin:26px 0 8px;font-size:18px}
p{margin:6px 0}ul{margin:8px 0;padding-left:20px}li{margin:6px 0}a{color:#a84100;font-weight:600;text-decoration:none}.soft{color:#565d68}
nav ul{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}nav li{margin:0}nav a{display:block;padding:9px 14px;border:1px solid #d9dce1;border-radius:10px;background:#f3f4f6;color:#1c1f24}.wide{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:15px;overflow-wrap:normal}
th,td{padding:8px 10px;border-bottom:1px solid #d9dce1;text-align:left;vertical-align:top}th{background:#f3f4f6}
article{margin:14px 0;padding:14px 18px;border:1px solid #d9dce1;border-radius:12px;break-inside:avoid}article h3{margin:0 0 6px}article b{font-weight:600}
@media print{body{max-width:none;padding:0;font-size:11pt}.wide{overflow:visible}table{font-size:9.5pt}h2,h3{break-after:avoid}tr{break-inside:avoid}}`;

/** The same for people: one page that opens in any browser and can be printed. */
export function knowledgePage({ proposals, sources: fromTrainer, today }: Input): string {
  const numbers = tables();
  const muscles = (all: Muscle[]) => all.map((m) => muscleNames[m]).join(', ');
  const areas = (all: string[]) => soreAreas.filter((a) => all.includes(a.value)).map((a) => a.label).join(', ');
  const nameOf = (id: string) => (programExercises as Record<string, ProgramExercise>)[id]?.name ?? id;
  const card = ({ proposal: p, state }: ReturnType<typeof approvedProposals>[number]) => {
    const source = sourceOf(p, fromTrainer);
    const facts: [string, string][] = [[words.audience, safe(p.audience)]];
    if (state !== 'broken' && p.kind === 'rule') { const rule = programRules[p.change.rule]; facts.unshift([rule.label, safe(ruleText(rule, p.change.value))]); }
    if (state !== 'broken' && p.kind === 'exercise') facts.unshift([words.insteadOf, safe(p.change.beside.map(nameOf).join(', '))]);
    facts.push([words.origin, safe(p.origin) + (source?.url ? ` (${link(source.title, source.url)})` : '')]);
    return `<article><h3>${safe(words.number)} ${p.id}. ${safe(p.title)}</h3><p class="soft">${safe(words[state])}</p><p><b>${safe(words.reason)}:</b> ${safe(p.reason)}</p>${facts.map(([name, text]) => `<p><b>${safe(name)}:</b> ${text}</p>`).join('')}</article>`;
  };
  const approved = approvedProposals(proposals);
  const parts: [id: string, title: string, html: string][] = [
    ...(Object.entries(knowledge().sections) as [SectionId, { title: string; rules: Record<string, string> }][]).map(([id, { title, rules }]): [string, string, string] =>
      [id, title, list(Object.values(rules).map(safe)) + (numbers[id] ?? []).map(table).join('')]),
    ['approved', words.approved, `<p class="soft">${safe(words.approvedAbout)}</p>${approved.map(card).join('') || `<p>${safe(words.none)}</p>`}`],
    ['exercises', words.exercises, `<p class="soft">${safe(words.exercisesAbout)}</p>${table({
      title: '', head: [words.exercise, words.otherName, words.muscles, words.from, words.leftOut],
      rows: exercises.map(([, e]) => [e.name, lang === 'en' ? e.albanian : e.english, muscles(e.main), labelOf(levels, e.from ?? 'beginner'), areas(e.avoid) || '–']),
    }).replace('<h3></h3>', '')}`],
    ['sources', words.sources, `<h3>${safe(words.guidelines)}</h3>${list(sources.guidelines.map(([name, url]) => link(name, url)))}<h3>${safe(words.books)}</h3>${list(sources.books.map(safe))}<h3>${safe(words.withoutSource)}</h3>${list(sources.own.map(safe))}`],
  ];
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(words.title)}</title><style>${css}</style></head><body>
<h1>${safe(words.title)}</h1><p class="soft">${safe(words.made.replace('{date}', formatDate(today)))}</p><p>${safe(words.own)}</p>
<nav><h2>${safe(words.contents)}</h2><ul>${parts.map(([id, title]) => `<li><a href="#${id}">${safe(title)}</a></li>`).join('')}</ul></nav>
${parts.map(([id, title, html]) => `<section id="${id}"><h2>${safe(title)}</h2>${html}</section>`).join('\n')}
</body></html>
`;
}
