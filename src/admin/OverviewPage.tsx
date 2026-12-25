import { goals, sports } from '../account/options';
import { placeOptions } from '../data/plans';
import { formatDate } from '../lib/date';
import { AdminPage } from './AdminPages';
import { loadOverview } from './data';
import { useLoad } from './useLoad';

export function OverviewPage() {
  const { data, error } = useLoad(loadOverview);
  if (!data) return <AdminPage title="Përmbledhja" error={error} loading />;

  const numbers = [
    { label: 'Anëtarë', value: data.members, note: `${data.new_members} të rinj në 7 ditët e fundit` },
    { label: 'Me përgjigje', value: data.with_profile, note: `${data.members - data.with_profile} nuk i kanë plotësuar ende` },
    { label: 'U stërvitën', value: data.trained, note: 'anëtarë në 7 ditët e fundit' },
    { label: 'Stërvitje', value: data.workouts, note: 'të shënuara në 7 ditët e fundit' },
  ];
  const weeks = data.weeks.map((w) => ({ ...w, label: formatDate(w.start) }));

  return (
    <AdminPage title="Përmbledhja" error={error}>
      <dl className="admin__numbers">
        {numbers.map((n) => <div key={n.label} className="card"><dt>{n.label}</dt><dd><b>{n.value}</b>{n.note}</dd></div>)}
      </dl>
      <div className="admin__columns">
        <Bars title="Anëtarë të rinj, sipas javës" rows={weeks.map((w) => ({ label: w.label, value: w.members }))} />
        <Bars title="Stërvitje, sipas javës" rows={weeks.map((w) => ({ label: w.label, value: w.workouts }))} />
        <Bars title="Sporti" rows={sports.map((o) => ({ label: o.label, value: data.sports[o.value] ?? 0 }))} />
        <Bars title="Qëllimi" rows={goals.map((o) => ({ label: o.label, value: data.goals[o.value] ?? 0 }))} />
        <Bars title="Vendi" rows={placeOptions.map((o) => ({ label: o.label, value: data.places[o.value] ?? 0 }))} />
      </div>
    </AdminPage>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; value: number }[] }) {
  const most = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="card">
      <h2>{title}</h2>
      <ul className="muscle-bars">
        {rows.map((r) => (
          <li key={r.label}>
            <span>{r.label}</span>
            <span className="muscle-bars__track" aria-hidden="true"><span style={{ width: `${(r.value / most) * 100}%` }} /></span>
            <b>{r.value}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
