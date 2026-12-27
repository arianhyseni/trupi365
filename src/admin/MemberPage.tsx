import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { goals, labelOf, levels, sports } from '../account/options';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { ConfirmBox } from '../components/ConfirmBox';
import { FormError } from '../components/FormParts';
import { placeOptions, workoutName } from '../data/plans';
import { linkTo } from '../i18n/address';
import { formatDate } from '../lib/date';
import { AdminPage } from './AdminPages';
import { deleteMember, loadMember, setAdmin, setBlocked, type MemberDetail } from './data';
import { formatDay } from './format';
import { useLoad } from './useLoad';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

export function MemberPage({ isSuper }: { isSuper: boolean }) {
  const { id = '' } = useParams();
  const { data: member, error, reload } = useLoad(() => loadMember(id), id);
  if (member === undefined) return <AdminPage title={t('Anëtari')} error={error} loading />;
  if (member === null) return <AdminPage title={t('Anëtari')}><p className="lead"><Rich text="Kjo llogari nuk ekziston më. <a>Kthehu te anëtarët</a>" tags={{ a: <Link to="/admin/anetaret" /> }} /></p></AdminPage>;

  const { profile } = member;
  const facts = [
    { label: 'Email', value: `${member.email ?? t('Pa email')}${member.confirmed ? '' : ` (${t('i pakonfirmuar')})`}` },
    { label: t('Regjistruar'), value: formatDay(member.created_at) },
    ...(profile ? [
      { label: t('Sporti'), value: profile.sport ? labelOf(sports, profile.sport) : t('Pa zgjedhur') },
      { label: t('Qëllimi'), value: profile.target_date ? t('{goal}, deri më {target_date}', { goal: labelOf(goals, profile.goal), target_date: formatDate(profile.target_date) }) : labelOf(goals, profile.goal) },
      { label: t('Përvoja'), value: labelOf(levels, profile.level) },
      { label: t('Vendi'), value: labelOf(placeOptions, profile.place) },
      { label: t('Koha'), value: t('{days_per_week} ditë në javë, {minutes} minuta', { days_per_week: profile.days_per_week, minutes: profile.minutes }) },
    ] : []),
  ];

  return (
    <AdminPage title={profile?.first_name ?? t('Pa emër')} error={error}>
      {(member.blocked || member.role) && (
        <p className="admin__tags">
          {member.blocked && <span className="tag tag--warn">{t('I bllokuar')}</span>}
          {member.role && <span className="tag">{member.role === 'super' ? 'Super admin' : 'Admin'}</span>}
        </p>
      )}
      <div className="admin__columns">
        <section className="card">
          <h2>{t('Llogaria')}</h2>
          <dl className="facts admin__facts">{facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
          {!profile && <p>{t('Nuk i ka plotësuar ende përgjigjet.')}</p>}
          <p>{t('Përgjigjet për shëndetin nuk shfaqen këtu, sepse anëtari i ka dhënë vetëm për programin e vet.')}</p>
        </section>
        <section className="card">
          <h2>{t('Stërvitjet')}</h2>
          <p>{member.workout_count === 0 ? t('Asnjë stërvitje e shënuar.') : member.workout_count > member.workouts.length ? t('{workout_count} gjithsej, këto janë {workouts} të fundit.', { workout_count: member.workout_count, workouts: member.workouts.length }) : t('{workout_count} gjithsej.', { workout_count: member.workout_count })}</p>
          <ul className="day-list">
            {member.workouts.map((w) => <li key={w.id}><span><b>{workoutName(w.name)}</b><small>{formatDate(w.performed_on)}</small></span>{w.minutes && <b>{w.minutes} min</b>}</li>)}
          </ul>
        </section>
      </div>
      <Actions member={member} isSuper={isSuper} reload={reload} />
    </AdminPage>
  );
}

type Action = 'password' | 'block' | 'unblock' | 'make_admin' | 'remove_admin' | 'delete';

const texts: Record<Action, { button: string; question: string; note: string; yes: string }> = {
  password: { button: t('Dërgo email për fjalëkalim të ri'), question: t('T\'i dërgojmë anëtarit email për fjalëkalim të ri?'), note: t('Fjalëkalimi i tanishëm punon derisa ta ndryshojë.'), yes: t('Po, dërgoje') },
  block: { button: t('Blloko'), question: t('Ta bllokojmë këtë llogari?'), note: t('Anëtari nuk mund të hyjë më. Nëse është i hyrë tani, kjo mund të zgjasë deri në një orë. Të dhënat ruhen.'), yes: t('Po, bllokoje') },
  unblock: { button: t('Zhblloko'), question: t('Ta zhbllokojmë këtë llogari?'), note: t('Anëtari mund të hyjë përsëri me të njëjtat të dhëna.'), yes: t('Po, zhbllokoje') },
  make_admin: { button: t('Bëje admin'), question: t('Ta bëjmë admin?'), note: t('Do t\'i shohë të gjithë anëtarët dhe mund t\'i bllokojë, t\'i ndryshojë ushtrimet dhe njoftimin.'), yes: t('Po, bëje admin') },
  remove_admin: { button: t('Hiqe si admin'), question: t('T\'ia heqim të drejtat e adminit?'), note: t('Llogaria mbetet si anëtar i zakonshëm.'), yes: t('Po, hiqja') },
  delete: { button: t('Fshi llogarinë'), question: t('Ta fshijmë llogarinë me të gjitha të dhënat?'), note: t('Përgjigjet dhe stërvitjet fshihen bashkë me të. Kjo nuk kthehet mbrapa.'), yes: t('Po, fshije') },
};

function Actions({ member, isSuper, reload }: { member: MemberDetail; isSuper: boolean; reload: () => Promise<void> }) {
  const navigate = useNavigate();
  const [asked, setAsked] = useState<Action | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const { busy, error, submit } = useSubmit(async () => {
    if (asked === 'password') {
      const { error } = await supabase.auth.resetPasswordForEmail(member.email!, { redirectTo: linkTo('/fjalekalim-i-ri') });
      if (error) throw error;
      setDone(t('Email-i u dërgua.'));
    } else if (asked === 'delete') {
      await deleteMember(member.id);
      return navigate('/admin/anetaret', { replace: true });
    } else if (asked === 'block' || asked === 'unblock') {
      await setBlocked(member.id, asked === 'block');
      setDone(asked === 'block' ? t('Llogaria u bllokua.') : t('Llogaria u zhbllokua.'));
    } else {
      await setAdmin(member.id, asked === 'make_admin');
      setDone(asked === 'make_admin' ? t('Anëtari u bë admin.') : t('Anëtari nuk është më admin.'));
    }
    setAsked(null);
    await reload();
  });

  // The database refuses the same things. An admin loses the role before being blocked or deleted.
  const actions: Action[] = [
    ...(member.email ? ['password' as const] : []),
    ...(!member.role ? [member.blocked ? 'unblock' as const : 'block' as const] : []),
    ...(isSuper && !member.role && member.confirmed && !member.blocked ? ['make_admin' as const] : []),
    ...(isSuper && member.role === 'admin' ? ['remove_admin' as const] : []),
    ...(isSuper && !member.role ? ['delete' as const] : []),
  ];
  const danger = asked === 'delete' || asked === 'block';

  return (
    <section className="admin__actions">
      <h2>{t('Veprimet')}</h2>
      <p role="status">{done}</p>
      {asked ? (
        <ConfirmBox label={texts[asked].button} no={t('Jo')} yes={busy ? t('Prit pak…') : texts[asked].yes} danger={danger} busy={busy} onNo={() => setAsked(null)} onYes={() => submit()}>
          <b>{texts[asked].question}</b> {texts[asked].note}
        </ConfirmBox>
      ) : (
        <div className="form__buttons">
          <Link className="button button--quiet" to={`/admin/mesazhet/${member.id}`}>{t('Shkruaji')}</Link>
          {actions.map((a) => <button key={a} type="button" className="button button--quiet" onClick={() => { setDone(null); setAsked(a); }}>{texts[a].button}</button>)}
        </div>
      )}
      <FormError message={error} />
    </section>
  );
}
