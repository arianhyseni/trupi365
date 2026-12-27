import { Link } from 'react-router';
import { useExerciseEdits } from '../account/exerciseEdits';
import { library } from '../data/library';
import { withEdit } from '../lib/exerciseEdit';
import { AdminPage } from './AdminPages';
import { loadLog, type LogAction, type LogRow } from './data';
import { exerciseCount, formatMoment, textCount } from './format';
import { useLoad } from './useLoad';
import { t } from '../i18n';

const actions: Record<LogAction, string> = {
  block: t('Bllokoi një llogari'),
  unblock: t('Zhbllokoi një llogari'),
  delete: t('Fshiu një llogari'),
  make_admin: t('Shtoi një admin'),
  remove_admin: t('Hoqi një admin'),
  exercise: t('Ndryshoi një ushtrim'),
  announcement: t('Ndryshoi njoftimin'),
  approve: t('Miratoi ushtrime'),
  unapprove: t('Hoqi miratimin'),
  add_source: t('Shtoi një burim'),
  delete_source: t('Fshiu një burim'),
  approve_proposal: t('Miratoi një propozim'),
  decline_proposal: t('Nuk pranoi një propozim'),
  comment_proposal: t('Kërkoi ndryshim te një propozim'),
  reopen_proposal: t('Ktheu prapa një vendim'),
  answer: t('I shkroi një anëtari'),
  texts: t('Ndryshoi fjalët e faqes'),
};

export function LogPage() {
  const { data, error } = useLoad(loadLog);
  return (
    <AdminPage title={t('Ditari')} error={error} loading={!data}>
      <p className="lead">{t('200 ndryshimet e fundit në panel. Llogaritë e fshira nuk kanë më emër këtu.')}</p>
      {data?.length === 0 && <p>{t('Ende asnjë ndryshim.')}</p>}
      <ul className="day-list">
        {data?.map((row) => (
          <li key={row.id}>
            <span><b>{actions[row.action]}</b><Subject row={row} /></span>
            <span className="admin__end"><small>{formatMoment(row.created_at)}</small><small>{row.admin ?? t('Llogari e fshirë')}</small></span>
          </li>
        ))}
      </ul>
    </AdminPage>
  );
}

function Subject({ row }: { row: LogRow }) {
  const edits = useExerciseEdits();
  if (row.member_id) return <small><Link to={`/admin/anetaret/${row.member_id}`}>{row.member}</Link></small>;
  if (row.action === 'texts') return <small>{textCount(row.amount ?? 0)}</small>;
  if (row.amount) return <small>{exerciseCount(row.amount)}</small>;
  const exercise = library.find((e) => e.id === row.exercise_id);
  return exercise ? <small><Link to={`/admin/ushtrimet/${exercise.id}`}>{withEdit(exercise, edits.get(exercise.id)).name}</Link></small> : null;
}
