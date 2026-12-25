import { Link } from 'react-router';
import { workoutName } from '../data/plans';
import { addDays, formatDate, todayIso } from '../lib/date';
import { AdminPage } from './AdminPages';
import { loadWorkouts } from './data';
import { weekOf } from './format';
import { ChosenFilters, PAGE, pageOf, Pager, useAddress } from './Pager';
import { useLoad } from './useLoad';
import { t } from '../i18n';

/** The workouts of all members, of one week, or of the last 7 days. */
export function WorkoutsPage() {
  const { params } = useAddress();
  const week = weekOf(params.get('java'));
  const recent = params.get('ditet') === '7';
  const from = week ?? (recent ? addDays(todayIso(), -6) : null);
  const to = week ? addDays(week, 6) : recent ? todayIso() : null;
  const { data, error } = useLoad(() => loadWorkouts(from, to, (pageOf(params) - 1) * PAGE, PAGE), params.toString());

  return (
    <AdminPage title={t('Stërvitjet')} error={error}>
      <ChosenFilters
        filters={week ? [{ name: 'java', label: t('Java nga {week}', { week: formatDate(week) }) }] : recent ? [{ name: 'ditet', label: t('7 ditët e fundit') }] : []}
      />
      <p className="muted" role="status">{data ? t('{total} stërvitje', { total: data.total }) : !error && t('Po hapet…')}</p>
      <ul className="admin__list">
        {data?.workouts.map((w) => (
          <li key={w.id}>
            <Link to={`/admin/anetaret/${w.member_id}`}>
              <span><b>{w.first_name ?? t('Pa emër')}</b><small>{w.email}</small></span>
              <span><small>{workoutName(w.name)}</small>{w.minutes && <small>{t('{minutes} minuta', { minutes: w.minutes })}</small>}</span>
              <span className="admin__end"><small>{formatDate(w.performed_on)}</small></span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager total={data?.total ?? 0} />
    </AdminPage>
  );
}
