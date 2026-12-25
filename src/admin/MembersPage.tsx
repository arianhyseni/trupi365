import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { goals, labelOf, sports, toSport } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { Choice } from '../components/Choice';
import { Field } from '../components/FormParts';
import { placeOptions } from '../data/plans';
import { formatDate, todayIso } from '../lib/date';
import { AdminPage } from './AdminPages';
import { download, membersCsv } from './csv';
import { loadMembers, type MemberRow, type MemberSearch, type MemberState } from './data';
import { formatDay, weekOf } from './format';
import { ChosenFilters, PAGE, pageOf, Pager, useAddress } from './Pager';
import { useLoad } from './useLoad';

/** The most rows the database gives at once. */
const EXPORT_PAGE = 500;

const states: { value: MemberState; label: string }[] = [
  { value: 'all', label: 'Të gjithë' },
  { value: 'new', label: 'Të rinj (7 ditë)' },
  { value: 'active', label: 'U stërvitën (7 ditë)' },
  { value: 'finished', label: 'Me përgjigje' },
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
  const { params, change } = useAddress();
  const search: MemberSearch = {
    search: params.get('kerko') ?? '',
    sport: toSport(params.get('sporti')),
    state: states.find((s) => s.value === params.get('gjendja'))?.value ?? 'all',
    goal: goals.find((o) => o.value === params.get('qellimi'))?.value ?? null,
    place: placeOptions.find((o) => o.value === params.get('vendi'))?.value ?? null,
    joinedWeek: weekOf(params.get('java')),
  };
  const [typed, setTyped] = useState(search.search);
  const { data, error } = useLoad(() => loadMembers(search, (pageOf(params) - 1) * PAGE, PAGE), params.toString());
  const saveFile = useSubmit(async () => download(`anetaret-${todayIso()}.csv`, membersCsv(await loadAll(search))));

  const find = (event: FormEvent) => { event.preventDefault(); change('kerko', typed.trim()); };
  const chosen = [
    ...(search.goal ? [{ name: 'qellimi', label: `Qëllimi: ${labelOf(goals, search.goal)}` }] : []),
    ...(search.place ? [{ name: 'vendi', label: `Vendi: ${labelOf(placeOptions, search.place)}` }] : []),
    ...(search.joinedWeek ? [{ name: 'java', label: `U regjistruan në javën nga ${formatDate(search.joinedWeek)}` }] : []),
  ];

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
      <ChosenFilters filters={chosen} />
      <div className="admin__count">
        <p className="muted" role="status">{data ? (data.total === 1 ? '1 anëtar' : `${data.total} anëtarë`) : !error && 'Po hapet…'}</p>
        {data && data.total > 0 && (
          <button type="button" className="button button--quiet" disabled={saveFile.busy} onClick={() => saveFile.submit()}>{saveFile.busy ? 'Po shkarkohet…' : 'Shkarko listën (CSV)'}</button>
        )}
      </div>
      <ul className="admin__list">{data?.members.map((m) => <Member key={m.id} member={m} />)}</ul>
      <Pager total={data?.total ?? 0} />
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
