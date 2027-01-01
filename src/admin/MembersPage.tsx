import { useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { goals, labelOf, sports, toSport } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { Field } from '../components/FormParts';
import { placeOptions } from '../data/plans';
import { fileReady } from './download';
import { t } from '../i18n';
import { todayIso } from '../lib/date';
import { AdminIcon } from './AdminIcon';
import { AdminPage } from './AdminPages';
import { membersCsv, saveCsv } from './csv';
import { loadMembers, type MemberRow, type MemberSearch, type MemberState } from './data';
import { useFacts } from './facts';
import { daysAgo } from './format';
import { MemberDetails } from './MemberDetails';
import { ChosenFilters, PAGE, pageOf, Pager, useAddress } from './Pager';
import { Chips, Initial, Nothing, Role, Split, SportPicture, State, trainingOf, useWide } from './Parts';
import { useLoad } from './useLoad';

/** The most rows the database gives at once. */
const EXPORT_PAGE = 500;

const states: { value: MemberState; label: string }[] = [
  { value: 'all', label: t('Të gjithë') },
  { value: 'new', label: t('Të rinj (7 ditë)') },
  { value: 'active', label: t('U stërvitën (7 ditë)') },
  { value: 'stopped', label: t('Kanë ndaluar') },
  { value: 'idle', label: t('Ende pa filluar') },
  { value: 'finished', label: t('Me përgjigje') },
  { value: 'unfinished', label: t('Pa përgjigje') },
  { value: 'blocked', label: t('Të bllokuar') },
];

const sportOptions = [{ value: 'all' as const, label: t('Çdo sport') }, ...sports.map((s) => ({ ...s, picture: <SportPicture sport={s.value} /> }))];

async function loadAll(search: MemberSearch): Promise<MemberRow[]> {
  const all: MemberRow[] = [];
  for (;;) {
    const { members } = await loadMembers(search, all.length, EXPORT_PAGE);
    all.push(...members);
    if (members.length < EXPORT_PAGE) return all;
  }
}

/** The numbers beside the filters that the overview doesn't have. */
async function loadCounts() {
  const [stopped, idle] = await Promise.all((['stopped', 'idle'] as const).map((state) => loadMembers({ search: '', sport: null, state, goal: null, place: null }, 0, 1)));
  return { stopped: stopped.total, idle: idle.total };
}

/** The search is in the address, so Back returns to the same list. */
export function MembersPage({ isSuper }: { isSuper: boolean }) {
  const { id } = useParams();
  const isWide = useWide();
  const { params, change } = useAddress();
  const { overview, refresh } = useFacts();
  const search: MemberSearch = {
    search: params.get('kerko') ?? '',
    sport: toSport(params.get('sporti')),
    state: states.find((s) => s.value === params.get('gjendja'))?.value ?? 'all',
    goal: goals.find((o) => o.value === params.get('qellimi'))?.value ?? null,
    place: placeOptions.find((o) => o.value === params.get('vendi'))?.value ?? null,
  };
  const [typed, setTyped] = useState(search.search);
  const { data, error, reload } = useLoad(() => loadMembers(search, (pageOf(params) - 1) * PAGE, PAGE), params.toString());
  const { data: more } = useLoad(loadCounts);
  const saveFile = useSubmit(async () => {
    const name = `${t('anëtarët')}-${todayIso()}.csv`;
    saveCsv(name, membersCsv(await loadAll(search)));
    fileReady(name);
  });
  // Beside the list there is room for one member from the start.
  const shown = id ?? (isWide ? data?.members[0]?.id : undefined);

  const find = (event: FormEvent) => { event.preventDefault(); change('kerko', typed.trim()); };
  const chosen = [
    ...(search.goal ? [{ name: 'qellimi', label: t('Qëllimi: {goal}', { goal: labelOf(goals, search.goal) }) }] : []),
    ...(search.place ? [{ name: 'vendi', label: t('Vendi: {place}', { place: labelOf(placeOptions, search.place) }) }] : []),
  ];
  const counts: Partial<Record<MemberState, number>> = overview ? {
    all: overview.members, new: overview.new_members, active: overview.trained, finished: overview.with_profile, unfinished: overview.members - overview.with_profile, blocked: overview.blocked, ...more,
  } : {};

  const list = (
    <>
      <form className="adm-search" role="search" onSubmit={find}>
        <Field label={t('Kërko emër ose email')} placeholder={t('Kërko emër ose email')} icon="search" type="search" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button className="button button--quiet">{t('Kërko')}</button>
      </form>
      <Chips label={t('Gjendja')} options={states.map((s) => ({ ...s, count: counts[s.value] }))} value={search.state} onChange={(v) => change('gjendja', v === 'all' ? '' : v)} />
      <Chips label={t('Sporti')} options={sportOptions} value={search.sport ?? 'all'} onChange={(v) => change('sporti', v === 'all' ? '' : v)} />
      <ChosenFilters filters={chosen} />
      <div className="adm-panel adm-panel--list">
        <div className="adm-members__head">
          <span role="status">{data ? (data.total === 1 ? t('1 anëtar') : t('{total} anëtarë', { total: data.total })) : !error && t('Po hapet…')}</span>
          <span aria-hidden="true">{t('Sporti')}</span><span aria-hidden="true">{t('Stërvitje')}</span><span aria-hidden="true">{t('E fundit')}</span>
        </div>
        <ul className="adm-rows adm-members">{data?.members.map((m) => <Member key={m.id} member={m} open={m.id === shown} />)}</ul>
        <Pager total={data?.total ?? 0} />
      </div>
    </>
  );

  return (
    <AdminPage
      title={t('Anëtarët')} error={error ?? saveFile.error}
      more={<button type="button" className="button button--quiet button--small" disabled={saveFile.busy || !data?.total} onClick={() => saveFile.submit()}><AdminIcon name="down" />{saveFile.busy ? t('Po shkarkohet…') : t('Shkarko listën (CSV)')}</button>}
    >
      <Split kind="members" open={id !== undefined} list={list}>
        {shown ? <MemberDetails key={shown} id={shown} isSuper={isSuper} onChange={async () => { await Promise.all([reload(), refresh()]); }} /> : <Nothing icon="people">{t('Zgjidh një anëtar.')}</Nothing>}
      </Split>
    </AdminPage>
  );
}

function Member({ member: m, open }: { member: MemberRow; open: boolean }) {
  const { search } = useLocation();
  return (
    <li>
      <Link to={{ pathname: `/admin/anetaret/${m.id}`, search }} aria-current={open || undefined}>
        <Initial name={m.first_name} email={m.email} />
        <span><span><b>{m.first_name ?? t('Pa emër')}</b>{m.role && <Role role={m.role} />}</span><small className="adm-cut">{m.email}</small></span>
        <span className="adm-members__sport"><SportPicture sport={m.sport} />{m.sport ? labelOf(sports, m.sport) : t('Pa sport')}</span>
        <span className="adm-members__count">{m.workouts}<span className="visually-hidden"> {t('stërvitje')}</span></span>
        {m.blocked ? <State tone="bad">{t('I bllokuar')}</State> : <State tone={trainingOf(m).tone}>{m.last_workout ? daysAgo(m.last_workout) : t('Pa filluar')}</State>}
      </Link>
    </li>
  );
}
