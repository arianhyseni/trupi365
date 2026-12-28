import { supabase } from '../account/supabase';
import { saveBuild, type Proposal } from './data';

/** Why Claude did not start. "unsure" means that no answer came, so it may have. */
export type BuildProblem = 'limit' | 'key' | 'unsure' | 'failed';

async function ask(body: object): Promise<{ ready: boolean; error?: BuildProblem }> {
  const { data, error } = await supabase.functions.invoke('build-idea', { body });
  if (error) throw error;
  return data;
}

/** Whether the button can start Claude. Without the secrets, or when nobody knows, the page says to ask in the project. */
export const canBuild = () => ask({ action: 'check' }).then(({ ready }) => ready, () => false);

export async function startBuild(id: number): Promise<BuildProblem | undefined> {
  const { ready, error } = await ask({ action: 'start', proposal: id });
  return ready ? error : 'key';
}

export type BuildStep = 'waiting' | 'building' | 'ready' | 'live';

export const stepOf = (p: Pick<Proposal, 'built_at' | 'build_started_at' | 'build_pr'>): BuildStep => (
  p.built_at ? 'live' : p.build_pr ? 'ready' : p.build_started_at ? 'building' : 'waiting'
);

/** Without anything to look at after this long, it can be started again. The database has the same limit. */
const STUCK_AFTER = 6 * 3_600_000;
export const isStuck = (p: Pick<Proposal, 'built_at' | 'build_started_at' | 'build_pr'>, now = Date.now()) => (
  stepOf(p) === 'building' && now - Date.parse(p.build_started_at!) > STUCK_AFTER
);

export interface PullRequest {
  number: number;
  state: 'open' | 'closed';
  merged_at: string | null;
  created_at: string;
  body: string | null;
  head: { repo: { full_name: string } | null };
}

const REPOSITORY = 'arianhyseni/trupi365';

/** What GitHub says about an idea that is being built, or null when nothing changed. Claude writes the number of the idea in the pull request. */
export function changeOf(p: Pick<Proposal, 'id' | 'build_started_at' | 'build_pr'>, pulls: PullRequest[]): { step: 'ready' | 'live' | 'stopped'; pr: number } | null {
  const mark = `<!-- trupi365-idea: ${p.id} -->`;
  // The repository is public, so a pull request from someone else's copy doesn't count.
  const own = pulls.filter((pull) => pull.head.repo?.full_name === REPOSITORY && pull.body?.includes(mark) && pull.created_at >= p.build_started_at!.slice(0, 19));
  const found = own.find((pull) => pull.merged_at) ?? own.find((pull) => pull.state === 'open');
  if (found) return found.merged_at ? { step: 'live', pr: found.number } : found.number === p.build_pr ? null : { step: 'ready', pr: found.number };
  const known = own.find((pull) => pull.number === p.build_pr);
  return known ? { step: 'stopped', pr: known.number } : null;
}

async function github<T>(path: string): Promise<T> {
  const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/pulls${path}`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`GitHub ${response.status}`);
  return response.json();
}

/** Saves how far the ideas are. Answers whether anything changed. */
export async function followBuilds(proposals: Proposal[]): Promise<boolean> {
  const building = proposals.filter((p) => ['building', 'ready'].includes(stepOf(p)));
  if (!building.length) return false;
  const newest = await github<PullRequest[]>('?state=all&sort=created&direction=desc&per_page=100');
  let changed = false;
  for (const p of building) {
    // One that waited long for a yes is no longer among the newest.
    const pulls = p.build_pr && !newest.some((pull) => pull.number === p.build_pr) ? [...newest, await github<PullRequest>(`/${p.build_pr}`)] : newest;
    const change = changeOf(p, pulls);
    if (!change) continue;
    await saveBuild(p.id, change.step, change.pr);
    changed = true;
  }
  return changed;
}
