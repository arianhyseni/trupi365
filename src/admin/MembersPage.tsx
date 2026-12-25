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
import { t } from '../i18n';

/** The most rows the database gives at once. */
const EXPORT_PAGE = 500;

const states: { value: MemberState; label: string }[] = [
  { value: 'all', label: t('Të gjithë') },
  { value: 'new', label: t('Të rinj (7 ditë)') },
  { value: 'active', label: t('U stërvitën (7 ditë)') },
  { value: 'finished', label: t('Me përgjigje') },
  { value: 'unfinished', label: t('Pa përgjigje') },
  { value: 'blocked', label: t('Të bllokuar') },
];

const sportOptions = [{ value: 'all', label: t('Çdo sport') }, ...sports] as const;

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
  const saveFile = useSubmit(async () => download(`${t('anëtarët')}-${todayIso()}.csv`, membersCsv(await loadAll(search))));

  const find = (event: FormEvent) => { event.preventDefault(); change('kerko', typed.trim()); };
  const chosen = [
    ...(search.goal ? [{ name: 'qellimi', label: t('Qëllimi: {goal}', { goal: labelOf(goals, search.goal) }) }] : []),
    ...(search.place ? [{ name: 'vendi', label: t('Vendi: {place}', { place: labelOf(placeOptions, search.place) }) }] : []),
    ...(search.joinedWeek ? [{ name: 'java', label: t('U regjistruan në javën nga {joinedWeek}', { joinedWeek: formatDate(search.joinedWeek) }) }] : []),
  ];

  return (
    <AdminPage title={t('Anëtarët')} error={error ?? saveFile.error}>
      <form className="admin__search" onSubmit={find}>
        <Field label={t('Kërko emër ose email')} type="search" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button className="button button--quiet">{t('Kërko')}</button>
      </form>
      <div className="admin__filters">
        <Choice label={t('Gjendja')} hideLabel options={states} value={search.state} onChange={(v) => change('gjendja', v === 'all' ? '' : v)} />
        <Choice label={t('Sporti')} hideLabel options={sportOptions} value={search.sport ?? 'all'} onChange={(v) => change('sporti', v === 'all' ? '' : v)} />
      </div>
      <ChosenFilters filters={chosen} />
      <div className="admin__count">
        <p className="muted" role="status">{data ? (data.total === 1 ? t('1 anëtar') : t('{total} anëtarë', { total: data.total })) : !error && t('Po hapet…')}</p>
        {data && data.total > 0 && (
          <button type="button" className="button button--quiet" disabled={saveFile.busy} onClick={() => saveFile.submit()}>{saveFile.busy ? t('Po shkarkohet…') : t('Shkarko listën (CSV)')}</button>
        )}
      </div>
      <ul className="admin__list">{data?.members.map((m) => <Member key={m.id} member={m} />)}</ul>
      <Pager total={data?.total ?? 0} />
    </AdminPage>
  );
}

function Member({ member: m }: { member: MemberRow }) {
  const workouts = m.last_workout
    ? t('{workouts} stërvitje, e fundit {last_workout}', { workouts: m.workouts, last_workout: formatDate(m.last_workout) })
    : t('Asnjë stërvitje');
  return (
    <li>
      <Link to={`/admin/anetaret/${m.id}`}>
        <span><b>{m.first_name ?? t('Pa emër')}</b><small>{m.email}</small></span>
        <span><small>{m.sport ? labelOf(sports, m.sport) : t('Pa sport')}</small><small>{workouts}</small></span>
        <span className="admin__end">
          {m.blocked && <span className="tag tag--warn">{t('I bllokuar')}</span>}
          {m.role && <span className="tag">{m.role === 'super' ? 'Super admin' : 'Admin'}</span>}
          <small>{t('Nga {created_at}', { created_at: formatDay(m.created_at) })}</small>
        </span>
      </Link>
    </li>
  );
}
