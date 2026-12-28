import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import { useNewMessages } from '../account/chat';
import { useExerciseEdits } from '../account/exerciseEdits';
import { goals, sports } from '../account/options';
import gym from '../assets/places/gym.webp';
import home from '../assets/places/home.webp';
import { library } from '../data/library';
import { placeOptions, shortWeekdays, weekdays } from '../data/plans';
import { t } from '../i18n';
import { addDays, formatDate, todayIso, weekdayOf } from '../lib/date';
import { AdminIcon } from './AdminIcon';
import { AdminPage } from './AdminPages';
import { loadKnowledge, loadMembers, loadOverview, loadWorkouts, type MemberPage } from './data';
import { useFacts } from './facts';
import { isShown } from './format';
import { Initial, lastDone, SportPicture, State, Tile } from './Parts';
import { sections } from './sections';
import { useLoad } from './useLoad';

/** Every member is in exactly one group. */
const groups = [
  { state: 'active', tone: 'good', title: t('Po stërviten'), none: t('Askush në 7 ditët e fundit.') },
  { state: 'stopped', tone: 'wait', title: t('Kanë ndaluar'), none: t('Askush nuk ka ndaluar.') },
  { state: 'idle', tone: 'off', title: t('Ende pa filluar'), none: t('Të gjithë kanë filluar.') },
] as const;

const SHOWN = 5;
/** The most rows the database gives at once. */
const MOST = 500;
const members = sections.members.to;

async function load() {
  const today = todayIso();
  const [overview, week, knowledge, ...people] = await Promise.all([
    loadOverview(),
    loadWorkouts(addDays(today, -6), today, 0, MOST),
    loadKnowledge(),
    ...groups.map((g) => loadMembers({ search: '', sport: null, state: g.state, goal: null, place: null }, 0, SHOWN)),
  ]);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => ({ day, count: week.workouts.filter((w) => w.performed_on === day).length }));
  return { ...overview, days, waiting: knowledge.proposals.filter((p) => p.status === 'open').length, groups: people };
}

export function OverviewPage() {
  const { data, error } = useLoad(load);
  const today = todayIso();
  const more = `${weekdays[weekdayOf(today)]}, ${formatDate(today)}`;
  if (!data) return <AdminPage title={t('Përmbledhja')} more={more} error={error} loading />;

  return (
    <AdminPage title={t('Përmbledhja')} more={more} error={error}>
      <ToDo waiting={data.waiting} />
      <div className="adm-overview">
        <section className="adm-panel">
          <div className="adm-sum">
            <Link to={members}><b>{data.members}</b><span>{t('anëtarë')}</span></Link>
            <Link className="button button--quiet button--small" to={`${members}?gjendja=new`}><AdminIcon name="personAdd" />{t('{n} të rinj në 7 ditë', { n: data.new_members })}</Link>
          </div>
          <div className="adm-stack" aria-hidden="true">
            {groups.map((g, i) => data.groups[i].total > 0 && <Link key={g.state} tabIndex={-1} style={{ flexGrow: data.groups[i].total }} data-tone={g.tone} to={`${members}?gjendja=${g.state}`} />)}
          </div>
          <div className="adm-three">
            {groups.map((g, i) => <Group key={g.state} {...g} page={data.groups[i]} />)}
          </div>
        </section>
        <section className="adm-panel adm-week">
          <div className="adm-sum"><Link to={`${sections.workouts.to}?ditet=7`}><b>{data.workouts}</b><span>{t('stërvitje')}<small>{t('në 7 ditët e fundit')}</small></span></Link></div>
          <Days days={data.days} />
          <Answers members={data.members} done={data.with_profile} />
        </section>
        <Bars title={t('Sporti')} rows={sports.map((o) => ({ label: o.label, value: data.sports[o.value] ?? 0, to: `${members}?sporti=${o.value}`, picture: <SportPicture sport={o.value} /> }))} />
        <Bars title={t('Qëllimi')} rows={goals.map((o) => ({ label: o.label, value: data.goals[o.value] ?? 0, to: `${members}?qellimi=${o.value}` }))} />
        <section className="adm-panel">
          <h2>{t('Vendi')}</h2>
          <div className="adm-places">
            {placeOptions.map((o) => <Link key={o.value} to={`${members}?vendi=${o.value}`} style={{ backgroundImage: `url(${o.value === 'gym' ? gym : home})` }}><b>{data.places[o.value] ?? 0}</b><span>{o.label}</span></Link>)}
          </div>
        </section>
      </div>
    </AdminPage>
  );
}

/** What waits for an admin, one press away. */
function ToDo({ waiting }: { waiting: number }) {
  const { members: messages } = useNewMessages();
  const edits = useExerciseEdits();
  const { announcement } = useFacts();
  const shown = isShown(announcement, todayIso());
  const { messages: chat, knowledge, exercises, announcement: bell } = sections;
  const list = [
    { to: chat.to, icon: chat.icon, color: chat.color, value: messages, text: t('{n:mesazh i ri|mesazhe të reja}', { n: messages }) },
    { to: knowledge.to, icon: 'idea' as const, color: knowledge.color, value: waiting, text: t('{n:pret|presin} vendim', { n: waiting }) },
    { to: exercises.to, icon: exercises.icon, color: exercises.color, value: library.filter((e) => !edits.get(e.id)?.approved).length, text: t('ushtrime pa u miratuar') },
    { to: bell.to, icon: bell.icon, color: bell.color, value: shown ? t('Ndezur') : t('Fikur'), text: shown && announcement?.ends_on ? t('deri më {date}', { date: formatDate(announcement.ends_on) }) : t('njoftimi') },
  ];
  return (
    <nav className="adm-todo" aria-label={t('Për t’u bërë')}>
      {list.map(({ to, icon, color, value, text }) => <Link key={to} to={to}><Tile icon={icon} color={color} /><span><b>{value}</b><small>{text}</small></span><AdminIcon name="next" /></Link>)}
    </nav>
  );
}

function Group({ state, tone, title, none, page }: (typeof groups)[number] & { page: MemberPage }) {
  return (
    <div>
      <h3><Link to={`${members}?gjendja=${state}`}><State tone={tone}>{title}</State><b>{page.total}</b></Link></h3>
      {page.total === 0 ? <p className="muted">{none}</p> : (
        <ul>
          {page.members.map((m) => (
            <li key={m.id}><Link to={`${members}/${m.id}`}><Initial name={m.first_name} email={m.email} /><span><b>{m.first_name ?? m.email}</b><small>{lastDone(m)}</small></span></Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Days({ days }: { days: { day: string; count: number }[] }) {
  const most = Math.max(1, ...days.map((d) => d.count));
  return (
    <ol className="adm-days">
      {days.map(({ day, count }) => (
        <li key={day} title={formatDate(day)}><b>{count}</b><i style={{ height: `${(count / most) * 100}%` }} /><span>{shortWeekdays[weekdayOf(day)]}</span></li>
      ))}
    </ol>
  );
}

/** How many answered the questions, as a ring. */
function Answers({ members: all, done }: { members: number; done: number }) {
  return (
    <Link className="adm-answers" to={`${members}?gjendja=unfinished`}>
      <span style={{ '--done': `${(done / Math.max(1, all)) * 100}%` } as CSSProperties} />
      <span><b>{t('{done} nga {all} me përgjigje', { done, all })}</b><small>{t('{n} nuk i kanë plotësuar ende', { n: all - done })}</small></span>
    </Link>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; value: number; to: string; picture?: ReactNode }[] }) {
  const most = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="adm-panel">
      <h2>{title}</h2>
      <ul className="adm-bars">
        {rows.map((r) => <li key={r.label}><Link to={r.to}>{r.picture}<span>{r.label}<i style={{ width: `${(r.value / most) * 100}%` }} /></span><b>{r.value}</b></Link></li>)}
      </ul>
    </section>
  );
}
