import { Link } from 'react-router';
import { useExerciseEdits } from '../account/exerciseEdits';
import { library } from '../data/library';
import { withEdit } from '../lib/exerciseEdit';
import { addDays, formatDate, todayIso } from '../lib/date';
import type { AdminIconName } from './AdminIcon';
import { AdminPage } from './AdminPages';
import { loadLog, type LogAction, type LogRow } from './data';
import { dayOf, exerciseCount, formatMoment, textCount } from './format';
import { Initial, Tile } from './Parts';
import { sections, type Section } from './sections';
import { useLoad } from './useLoad';
import { t } from '../i18n';

const colors = { good: '#23804f', bad: '#b3282e', quiet: '#646d78' };
const { messages, members, exercises, knowledge, texts, announcement, admins } = sections;

/** What was done, the drawing on its dot, and the section it belongs to. */
const actions: Record<LogAction, { text: string; icon: AdminIconName; color: string; section: Section }> = {
  block: { text: t('Bllokoi një llogari'), icon: 'lock', color: colors.bad, section: members },
  unblock: { text: t('Zhbllokoi një llogari'), icon: 'unlock', color: colors.good, section: members },
  delete: { text: t('Fshiu një llogari'), icon: 'bin', color: colors.bad, section: members },
  remove_second_step: { text: t('Hoqi hapin e dytë të një anëtari'), icon: 'key', color: colors.quiet, section: members },
  make_admin: { text: t('Shtoi një admin'), icon: 'admin', color: admins.color, section: admins },
  remove_admin: { text: t('Hoqi një admin'), icon: 'personOff', color: colors.quiet, section: admins },
  exercise: { text: t('Ndryshoi një ushtrim'), icon: 'edit', color: exercises.color, section: exercises },
  announcement: { text: t('Ndryshoi njoftimin'), icon: 'bell', color: announcement.color, section: announcement },
  approve: { text: t('Miratoi ushtrime'), icon: 'tick', color: colors.good, section: exercises },
  unapprove: { text: t('Hoqi miratimin'), icon: 'close', color: colors.quiet, section: exercises },
  add_source: { text: t('Shtoi një burim'), icon: 'book', color: knowledge.color, section: knowledge },
  delete_source: { text: t('Fshiu një burim'), icon: 'bin', color: colors.bad, section: knowledge },
  approve_proposal: { text: t('Miratoi një propozim'), icon: 'idea', color: colors.good, section: knowledge },
  decline_proposal: { text: t('Nuk pranoi një propozim'), icon: 'idea', color: colors.quiet, section: knowledge },
  comment_proposal: { text: t('Kërkoi ndryshim te një propozim'), icon: 'idea', color: knowledge.color, section: knowledge },
  reopen_proposal: { text: t('Ktheu prapa një vendim'), icon: 'idea', color: colors.quiet, section: knowledge },
  build_idea: { text: t('Nisi ndërtimin e një ideje'), icon: 'idea', color: knowledge.color, section: knowledge },
  answer: { text: t('I shkroi një anëtari'), icon: 'chat', color: messages.color, section: messages },
  stop_messages: { text: t('Ndali mesazhet e një anëtari'), icon: 'chatOff', color: colors.bad, section: messages },
  allow_messages: { text: t('Lejoi përsëri mesazhet e një anëtari'), icon: 'chat', color: colors.good, section: messages },
  texts: { text: t('Ndryshoi fjalët e faqes'), icon: 'word', color: texts.color, section: texts },
};

/** The most common first. */
function countBy<K>(rows: LogRow[], keyOf: (row: LogRow) => K): [K, number][] {
  const counts = new Map<K, number>();
  for (const row of rows) counts.set(keyOf(row), (counts.get(keyOf(row)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export function LogPage() {
  const { data, error } = useLoad(loadLog);
  const rows = data ?? [];
  const days = [...new Set(rows.map((row) => dayOf(row.created_at)))];
  const today = todayIso();
  const who = countBy(rows, (row) => row.admin);
  const what = countBy(rows, (row) => actions[row.action].section);
  return (
    <AdminPage title={t('Ditari')} more={t('200 ndryshimet e fundit')} error={error} loading={!data}>
      {rows.length === 0 ? <p>{t('Ende asnjë ndryshim.')}</p> : (
        <div className="adm-split adm-split--log">
          <section className="adm-panel adm-log">
            {days.map((day) => (
              <div key={day}>
                <h2>{day === today ? t('Sot') : day === addDays(today, -1) ? t('Dje') : formatDate(day)}</h2>
                <ol>
                  {rows.filter((row) => dayOf(row.created_at) === day).map((row) => (
                    <li key={row.id}>
                      <time>{formatMoment(row.created_at).slice(-5)}</time>
                      <Tile icon={actions[row.action].icon} color={actions[row.action].color} />
                      <span><b>{actions[row.action].text}</b><Subject row={row} /></span>
                      <small>{row.admin ?? t('Llogari e fshirë')}</small>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </section>
          <aside>
            <section className="adm-panel">
              <h2>{t('Kush')}</h2>
              <ul className="adm-bars">{who.map(([name, count]) => <li key={name}><div><Initial name={name} email={name} /><span>{name ?? t('Llogari e fshirë')}<i style={{ width: `${(count / who[0][1]) * 100}%` }} /></span><b>{count}</b></div></li>)}</ul>
            </section>
            <section className="adm-panel">
              <h2>{t('Çfarë')}</h2>
              <ul className="adm-bars">{what.map(([section, count]) => <li key={section.to}><div><Tile icon={section.icon} color={section.color} /><span>{section.name}<i style={{ width: `${(count / what[0][1]) * 100}%`, background: section.color }} /></span><b>{count}</b></div></li>)}</ul>
            </section>
          </aside>
        </div>
      )}
    </AdminPage>
  );
}

function Subject({ row }: { row: LogRow }) {
  const edits = useExerciseEdits();
  if (row.member_id) return <Link className="adm-subject" to={`/admin/anetaret/${row.member_id}`}>{row.member}</Link>;
  if (row.action === 'texts') return <small>{textCount(row.amount ?? 0)}</small>;
  if (row.amount) return <small>{exerciseCount(row.amount)}</small>;
  const exercise = library.find((e) => e.id === row.exercise_id);
  return exercise ? <Link className="adm-subject" to={`/admin/ushtrimet/${exercise.id}`}>{withEdit(exercise, edits.get(exercise.id)).name}</Link> : null;
}
