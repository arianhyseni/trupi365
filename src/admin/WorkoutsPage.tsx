import { Link } from 'react-router';
import { weekdays, workoutName } from '../data/plans';
import { addDays, formatDate, todayIso, weekdayOf } from '../lib/date';
import { AdminPage } from './AdminPages';
import { loadWorkouts } from './data';
import { PAGE, pageOf, Pager, useAddress } from './Pager';
import { Chips, Initial } from './Parts';
import { useLoad } from './useLoad';
import { t } from '../i18n';

/** The workouts of all members, or of the last 7 days. */
export function WorkoutsPage() {
  const { params, change } = useAddress();
  const recent = params.get('ditet') === '7';
  const from = recent ? addDays(todayIso(), -6) : null;
  const to = recent ? todayIso() : null;
  const { data, error } = useLoad(() => loadWorkouts(from, to, (pageOf(params) - 1) * PAGE, PAGE), params.toString());

  const days = [...new Set(data?.workouts.map((w) => w.performed_on))];

  return (
    <AdminPage title={t('Stërvitjet')} more={data && t('{total} stërvitje', { total: data.total })} error={error} loading={!data}>
      <Chips label={t('Koha')} options={periods} value={recent ? '7' : 'all'} onChange={(v) => change('ditet', v === '7' ? '7' : '')} />
      {data?.total === 0 && <p className="muted adm-message">{t('Asnjë stërvitje e shënuar.')}</p>}
      {days.map((day) => (
        <section key={day} className="adm-panel adm-day">
          <h2>{weekdays[weekdayOf(day)]}<small>{formatDate(day)}</small></h2>
          <ul className="adm-rows">
            {data?.workouts.filter((w) => w.performed_on === day).map((w) => (
              <li key={w.id}>
                <Link to={`/admin/anetaret/${w.member_id}`}><Initial name={w.first_name} email={w.email} /><span><b>{w.first_name ?? w.email ?? t('Pa emër')}</b><small>{workoutName(w.name)}</small></span>{w.minutes && <small>{w.minutes} min</small>}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Pager total={data?.total ?? 0} />
    </AdminPage>
  );
}

const periods = [{ value: 'all' as const, label: t('Të gjitha') }, { value: '7' as const, label: t('7 ditët e fundit') }];
