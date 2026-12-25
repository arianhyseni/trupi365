import { Link } from 'react-router';
import { goals, sports } from '../account/options';
import { placeOptions } from '../data/plans';
import { formatDate } from '../lib/date';
import { AdminPage } from './AdminPages';
import { loadOverview } from './data';
import { useLoad } from './useLoad';
import { t } from '../i18n';

export function OverviewPage() {
  const { data, error } = useLoad(loadOverview);
  if (!data) return <AdminPage title={t('Përmbledhja')} error={error} loading />;

  const members = '/admin/anetaret';
  const numbers = [
    { label: t('Anëtarë'), value: data.members, to: members, note: t('{new_members} të rinj në 7 ditët e fundit', { new_members: data.new_members }), noteTo: `${members}?gjendja=new` },
    { label: t('Me përgjigje'), value: data.with_profile, to: `${members}?gjendja=finished`, note: t('{n} nuk i kanë plotësuar ende', { n: data.members - data.with_profile }), noteTo: `${members}?gjendja=unfinished` },
    { label: t('U stërvitën'), value: data.trained, to: `${members}?gjendja=active`, note: t('anëtarë në 7 ditët e fundit') },
    { label: t('Stërvitje'), value: data.workouts, to: '/admin/stervitjet?ditet=7', note: t('të shënuara në 7 ditët e fundit') },
  ];
  const weeks = data.weeks.map((w) => ({ ...w, label: formatDate(w.start) }));

  return (
    <AdminPage title={t('Përmbledhja')} error={error}>
      <dl className="admin__numbers">
        {numbers.map((n) => (
          <div key={n.label} className="card">
            <dt>{n.label}</dt>
            <dd>
              <Link className="admin__number" to={n.to} aria-label={t('{label}: {value}. Hap listën', { label: n.label, value: n.value })}>{n.value}</Link>
              {n.noteTo ? <Link className="admin__note" to={n.noteTo}>{n.note}</Link> : n.note}
            </dd>
          </div>
        ))}
      </dl>
      <div className="admin__columns">
        <Bars title={t('Anëtarë të rinj, sipas javës')} rows={weeks.map((w) => ({ label: w.label, value: w.members, to: `${members}?java=${w.start}` }))} />
        <Bars title={t('Stërvitje, sipas javës')} rows={weeks.map((w) => ({ label: w.label, value: w.workouts, to: `/admin/stervitjet?java=${w.start}` }))} />
        <Bars title={t('Sporti')} rows={sports.map((o) => ({ label: o.label, value: data.sports[o.value] ?? 0, to: `${members}?sporti=${o.value}` }))} />
        <Bars title={t('Qëllimi')} rows={goals.map((o) => ({ label: o.label, value: data.goals[o.value] ?? 0, to: `${members}?qellimi=${o.value}` }))} />
        <Bars title={t('Vendi')} rows={placeOptions.map((o) => ({ label: o.label, value: data.places[o.value] ?? 0, to: `${members}?vendi=${o.value}` }))} />
      </div>
    </AdminPage>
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
