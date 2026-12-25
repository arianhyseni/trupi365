import { Link } from 'react-router';
import { addDays, formatDate, todayIso } from '../lib/date';
import { AdminPage } from './AdminPages';
import { loadWorkouts } from './data';
import { ChosenFilters, PAGE, pageOf, Pager, useAddress } from './Pager';
import { useLoad } from './useLoad';

/** The workouts of all members, or of the last 7 days. */
export function WorkoutsPage() {
  const { params } = useAddress();
  const recent = params.get('ditet') === '7';
  const from = recent ? addDays(todayIso(), -6) : null;
  const to = recent ? todayIso() : null;
  const { data, error } = useLoad(() => loadWorkouts(from, to, (pageOf(params) - 1) * PAGE, PAGE), params.toString());

  return (
    <AdminPage title="Stërvitjet" error={error}>
      <ChosenFilters filters={recent ? [{ name: 'ditet', label: '7 ditët e fundit' }] : []} />
      <p className="muted" role="status">{data ? `${data.total} stërvitje` : !error && 'Po hapet…'}</p>
      <ul className="admin__list">
        {data?.workouts.map((w) => (
          <li key={w.id}>
            <Link to={`/admin/anetaret/${w.member_id}`}>
              <span><b>{w.first_name ?? 'Pa emër'}</b><small>{w.email}</small></span>
              <span><small>{w.name}</small>{w.minutes && <small>{w.minutes} minuta</small>}</span>
              <span className="admin__end"><small>{formatDate(w.performed_on)}</small></span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager total={data?.total ?? 0} />
    </AdminPage>
  );
}
