import { Link } from 'react-router';
import { goals, sports } from '../account/options';
import { placeOptions } from '../data/plans';
import { AdminPage } from './AdminPages';
import { loadMembers, loadOverview, type MemberPage, type MemberRow } from './data';
import { dayOf, daysAgo } from './format';
import { useLoad } from './useLoad';

const joined = (m: MemberRow) => `U regjistrua ${daysAgo(dayOf(m.created_at))}`;
const trained = (m: MemberRow) => (m.last_workout ? `U stërvit ${daysAgo(m.last_workout)}` : joined(m));

/** Every member is in exactly one group. */
const groups = [
  { state: 'active', title: 'Po stërviten', about: 'në 7 ditët e fundit', none: 'Askush në 7 ditët e fundit.', say: trained },
  { state: 'stopped', title: 'Kanë ndaluar', about: 'asnjë stërvitje në 7 ditët e fundit', none: 'Askush nuk ka ndaluar.', say: trained },
  { state: 'idle', title: 'Ende pa filluar', about: 'u regjistruan, por nuk janë stërvitur', none: 'Të gjithë kanë filluar.', say: joined },
] as const;

const SHOWN = 5;

async function load() {
  const [overview, ...members] = await Promise.all([
    loadOverview(),
    ...groups.map((g) => loadMembers({ search: '', sport: null, state: g.state, goal: null, place: null }, 0, SHOWN)),
  ]);
  return { ...overview, groups: members };
}

export function OverviewPage() {
  const { data, error } = useLoad(load);
  if (!data) return <AdminPage title="Përmbledhja" error={error} loading />;

  const members = '/admin/anetaret';
  const numbers = [
    { label: 'Anëtarë', value: data.members, to: members, note: `${data.new_members} të rinj në 7 ditët e fundit`, noteTo: `${members}?gjendja=new` },
    { label: 'Me përgjigje', value: data.with_profile, to: `${members}?gjendja=finished`, note: `${data.members - data.with_profile} nuk i kanë plotësuar ende`, noteTo: `${members}?gjendja=unfinished` },
    { label: 'U stërvitën', value: data.trained, to: `${members}?gjendja=active`, note: 'anëtarë në 7 ditët e fundit' },
    { label: 'Stërvitje', value: data.workouts, to: '/admin/stervitjet?ditet=7', note: 'të shënuara në 7 ditët e fundit' },
  ];

  return (
    <AdminPage title="Përmbledhja" error={error}>
      <dl className="admin__numbers">
        {numbers.map((n) => (
          <div key={n.label} className="card">
            <dt>{n.label}</dt>
            <dd>
              <Link className="admin__number" to={n.to} aria-label={`${n.label}: ${n.value}. Hap listën`}>{n.value}</Link>
              {n.noteTo ? <Link className="admin__note" to={n.noteTo}>{n.note}</Link> : n.note}
            </dd>
          </div>
        ))}
      </dl>
      <div className="admin__columns admin__columns--three">
        {groups.map((g, i) => <Group key={g.state} {...g} page={data.groups[i]} />)}
      </div>
      <div className="admin__columns admin__columns--three">
        <Bars title="Sporti" rows={sports.map((o) => ({ label: o.label, value: data.sports[o.value] ?? 0, to: `${members}?sporti=${o.value}` }))} />
        <Bars title="Qëllimi" rows={goals.map((o) => ({ label: o.label, value: data.goals[o.value] ?? 0, to: `${members}?qellimi=${o.value}` }))} />
        <Bars title="Vendi" rows={placeOptions.map((o) => ({ label: o.label, value: data.places[o.value] ?? 0, to: `${members}?vendi=${o.value}` }))} />
      </div>
    </AdminPage>
  );
}

function Group({ state, title, about, none, say, page }: (typeof groups)[number] & { page: MemberPage }) {
  return (
    <section className="card">
      <h2 className="admin__group"><span className={`admin__dot admin__dot--${state}`} aria-hidden="true" />{title}<b>{page.total}</b></h2>
      <p className="muted">{about}</p>
      {page.total === 0 ? <p className="admin__none">{none}</p> : (
        <ul className="admin__people">
          {page.members.map((m) => (
            <li key={m.id}><Link to={`/admin/anetaret/${m.id}`}><b>{m.first_name ?? m.email}</b><small>{say(m)}</small></Link></li>
          ))}
        </ul>
      )}
      {page.total > SHOWN && <Link className="admin__note" to={`/admin/anetaret?gjendja=${state}`}>Shiko të {page.total}</Link>}
    </section>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; value: number; to: string }[] }) {
  const most = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="card">
      <h2>{title}</h2>
      <ul className="muscle-bars admin__bars">
        {rows.map((r) => (
          <li key={r.label}>
            <Link to={r.to}>{r.label}</Link>
            <span className="muscle-bars__track" aria-hidden="true"><span style={{ width: `${(r.value / most) * 100}%` }} /></span>
            <b>{r.value}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
