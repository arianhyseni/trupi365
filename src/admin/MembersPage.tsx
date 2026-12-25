import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { labelOf, sports, toSport } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { Choice } from '../components/Choice';
import { Field } from '../components/FormParts';
import { formatDate, todayIso } from '../lib/date';
import { AdminPage } from './AdminPages';
import { download, membersCsv } from './csv';
import { loadMembers, type MemberRow, type MemberSearch, type MemberState } from './data';
import { formatDay } from './format';
import { useLoad } from './useLoad';

const PAGE = 25;
/** The most rows the database gives at once. */
const EXPORT_PAGE = 500;

const states: { value: MemberState; label: string }[] = [
  { value: 'all', label: 'Të gjithë' },
  { value: 'active', label: 'U stërvitën këtë javë' },
  { value: 'unfinished', label: 'Pa përgjigje' },
  { value: 'blocked', label: 'Të bllokuar' },
];

const sportOptions = [{ value: 'all', label: 'Çdo sport' }, ...sports] as const;

async function loadAll(search: MemberSearch): Promise<MemberRow[]> {
  const all: MemberRow[] = [];
  for (;;) {
    const { members } = await loadMembers(search, all.length, EXPORT_PAGE);
    all.push(...members);
    if (members.length < EXPORT_PAGE) return all;
  }
}

/** The search is in the address, so Back returns to the same list. */
export function MembersPage() {
  const [params, setParams] = useSearchParams();
  const search: MemberSearch = {
    search: params.get('kerko') ?? '',
    sport: toSport(params.get('sporti')),
    state: states.find((s) => s.value === params.get('gjendja'))?.value ?? 'all',
  };
  const page = Math.max(1, Math.floor(Number(params.get('faqja'))) || 1);
  const [typed, setTyped] = useState(search.search);
  const { data, error } = useLoad(() => loadMembers(search, (page - 1) * PAGE, PAGE), params.toString());
  const saveFile = useSubmit(async () => download(`anetaret-${todayIso()}.csv`, membersCsv(await loadAll(search))));

  /** Any other change starts again on the first page. */
  const change = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (name !== 'faqja') next.delete('faqja');
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  };
  const find = (event: FormEvent) => { event.preventDefault(); change('kerko', typed.trim()); };
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE));

  return (
    <AdminPage title="Anëtarët" error={error ?? saveFile.error}>
      <form className="admin__search" onSubmit={find}>
        <Field label="Kërko emër ose email" type="search" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button className="button button--quiet">Kërko</button>
      </form>
      <div className="admin__filters">
        <Choice label="Gjendja" hideLabel options={states} value={search.state} onChange={(v) => change('gjendja', v === 'all' ? '' : v)} />
        <Choice label="Sporti" hideLabel options={sportOptions} value={search.sport ?? 'all'} onChange={(v) => change('sporti', v === 'all' ? '' : v)} />
      </div>
      <div className="admin__count">
        <p className="muted" role="status">{data ? (data.total === 1 ? '1 anëtar' : `${data.total} anëtarë`) : !error && 'Po hapet…'}</p>
        {data && data.total > 0 && (
          <button type="button" className="button button--quiet" disabled={saveFile.busy} onClick={() => saveFile.submit()}>{saveFile.busy ? 'Po shkarkohet…' : 'Shkarko listën (CSV)'}</button>
        )}
      </div>
      <ul className="admin__list">{data?.members.map((m) => <Member key={m.id} member={m} />)}</ul>
      {pages > 1 && (
        <nav className="admin__pages" aria-label="Faqet">
          <button type="button" className="button button--quiet" disabled={page <= 1} onClick={() => change('faqja', String(page - 1))}>Mbrapa</button>
          <span>Faqja {page} nga {pages}</span>
          <button type="button" className="button button--quiet" disabled={page >= pages} onClick={() => change('faqja', String(page + 1))}>Tjetra</button>
        </nav>
      )}
    </AdminPage>
  );
}

function Member({ member: m }: { member: MemberRow }) {
  const workouts = m.last_workout
    ? `${m.workouts} stërvitje, e fundit ${formatDate(m.last_workout)}`
    : 'Asnjë stërvitje';
  return (
    <li>
      <Link to={`/admin/anetaret/${m.id}`}>
        <span><b>{m.first_name ?? 'Pa emër'}</b><small>{m.email}</small></span>
        <span><small>{m.sport ? labelOf(sports, m.sport) : 'Pa sport'}</small><small>{workouts}</small></span>
        <span className="admin__end">
          {m.blocked && <span className="tag tag--warn">I bllokuar</span>}
          {m.role && <span className="tag">{m.role === 'super' ? 'Super admin' : 'Admin'}</span>}
          <small>Nga {formatDay(m.created_at)}</small>
        </span>
      </Link>
    </li>
  );
}
