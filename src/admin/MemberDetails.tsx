import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { goals, labelOf, levels, sports } from '../account/options';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import gym from '../assets/places/gym.webp';
import home from '../assets/places/home.webp';
import { ConfirmBox } from '../components/ConfirmBox';
import { FormError } from '../components/FormParts';
import { Rich } from '../components/Rich';
import { placeOptions, workoutName } from '../data/plans';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { linkTo } from '../i18n/address';
import { formatDate } from '../lib/date';
import { AdminIcon, type AdminIconName } from './AdminIcon';
import { deleteMember, loadMember, removeSecondStep, setAdmin, setBlocked, type MemberDetail } from './data';
import { formatDay } from './format';
import { BackToList, Initial, Role, SportPicture, State, trainingOf } from './Parts';
import { useLoad } from './useLoad';

/** Everything an admin may know about one member, beside the list. */
export function MemberDetails({ id, isSuper, onChange }: { id: string; isSuper: boolean; onChange: () => Promise<void> }) {
  const { search } = useLocation();
  const [all, setAll] = useState(false);
  const { data: member, error, reload } = useLoad(() => loadMember(id));
  const back = <BackToList to={`/admin/anetaret${search}`} />;
  if (member === undefined) return <>{back}<p className="page-status" role="status">{error ?? t('Po hapet…')}</p></>;
  if (member === null) return <>{back}<p><Rich text="Kjo llogari nuk ekziston më. <a>Kthehu te anëtarët</a>" tags={{ a: <Link to="/admin/anetaret" /> }} /></p></>;

  const { profile, workouts } = member;
  const training = trainingOf({ last_workout: workouts[0]?.performed_on ?? null });
  const facts: { icon: AdminIconName; label: string; value: string }[] = [
    ...(profile ? [
      { icon: 'aim' as const, label: t('Qëllimi'), value: profile.target_date ? t('{goal}, deri më {target_date}', { goal: labelOf(goals, profile.goal), target_date: formatDate(profile.target_date) }) : labelOf(goals, profile.goal) },
      { icon: 'level' as const, label: t('Përvoja'), value: labelOf(levels, profile.level) },
      { icon: 'clock' as const, label: t('Koha'), value: t('{days_per_week} ditë në javë, {minutes} minuta', { days_per_week: profile.days_per_week, minutes: profile.minutes }) },
    ] : []),
    { icon: 'calendar', label: t('Regjistruar'), value: formatDay(member.created_at) },
  ];

  return (
    <>
      {back}
      <header className="adm-who">
        <Initial name={profile?.first_name ?? null} email={member.email} />
        <span>
          <h2>{profile?.first_name ?? t('Pa emër')}</h2>
          <small>{member.email ?? t('Pa email')}{!member.confirmed && ` (${t('i pakonfirmuar')})`}</small>
          <span className="adm-who__state"><State tone={training.tone}>{training.text}</State>{member.blocked && <State tone="bad">{t('I bllokuar')}</State>}{member.role && <Role role={member.role} />}</span>
        </span>
      </header>
      {profile ? (
        <div className="adm-pictures">
          <div><SportPicture sport={profile.sport} /><small>{t('Sporti')}</small><b>{profile.sport ? labelOf(sports, profile.sport) : t('Pa zgjedhur')}</b></div>
          <div style={{ backgroundImage: `url(${profile.place === 'gym' ? gym : home})` }}><small>{t('Vendi')}</small><b>{labelOf(placeOptions, profile.place)}</b></div>
        </div>
      ) : <p className="adm-note"><AdminIcon name="info" />{t('Nuk i ka plotësuar ende përgjigjet.')}</p>}
      <dl className="adm-facts">{facts.map((f) => <div key={f.label}><dt><AdminIcon name={f.icon} />{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
      <section className="adm-done">
        <h3>{t('Stërvitjet')}<b>{member.workout_count}</b></h3>
        {workouts.length === 0 && <p className="muted">{t('Asnjë stërvitje e shënuar.')}</p>}
        <ul>{(all ? workouts : workouts.slice(0, 4)).map((w) => <li key={w.id}><b>{workoutName(w.name)}</b><span>{formatDate(w.performed_on)}{w.minutes && `, ${w.minutes} min`}</span></li>)}</ul>
        {workouts.length > 4 && !all && <button type="button" className="button button--quiet button--small" onClick={() => setAll(true)}>{t('Shfaq {n} të fundit', { n: workouts.length })}</button>}
      </section>
      <p className="adm-note"><AdminIcon name="info" />{t('Përgjigjet për shëndetin nuk shfaqen këtu.')}</p>
      <Actions member={member} isSuper={isSuper} reload={async () => { await Promise.all([reload(), onChange()]); }} onDeleted={onChange} />
    </>
  );
}

type Action = 'password' | 'second_step' | 'block' | 'unblock' | 'make_admin' | 'remove_admin' | 'delete';

const texts: Record<Action, { icon: AdminIconName; button: string; question: string; note: string; yes: string }> = {
  password: { icon: 'key', button: t('Dërgo email për fjalëkalim të ri'), question: t('T\'i dërgojmë anëtarit email për fjalëkalim të ri?'), note: t('Fjalëkalimi i tanishëm punon derisa ta ndryshojë.'), yes: t('Po, dërgoje') },
  second_step: { icon: 'key', button: t('Hiq hapin e dytë'), question: t('T\'ia heqim hapin e dytë të hyrjes?'), note: t('Vetëm kur anëtari e ka humbur telefonin dhe e ka kërkuar nga email-i i vet. Pastaj hyn pa kod.'), yes: t('Po, hiqe') },
  block: { icon: 'lock', button: t('Blloko'), question: t('Ta bllokojmë këtë llogari?'), note: t('Anëtari nuk mund të hyjë më. Nëse është i hyrë tani, kjo mund të zgjasë deri në një orë. Të dhënat ruhen.'), yes: t('Po, bllokoje') },
  unblock: { icon: 'unlock', button: t('Zhblloko'), question: t('Ta zhbllokojmë këtë llogari?'), note: t('Anëtari mund të hyjë përsëri me të njëjtat të dhëna.'), yes: t('Po, zhbllokoje') },
  make_admin: { icon: 'admin', button: t('Bëje admin'), question: t('Ta bëjmë admin?'), note: t('Do t\'i shohë të gjithë anëtarët dhe mund t\'i bllokojë, t\'i ndryshojë ushtrimet dhe njoftimin.'), yes: t('Po, bëje admin') },
  remove_admin: { icon: 'personOff', button: t('Hiqe si admin'), question: t('T\'ia heqim të drejtat e adminit?'), note: t('Llogaria mbetet si anëtar i zakonshëm.'), yes: t('Po, hiqja') },
  delete: { icon: 'bin', button: t('Fshi llogarinë'), question: t('Ta fshijmë llogarinë me të gjitha të dhënat?'), note: t('Përgjigjet dhe stërvitjet fshihen bashkë me të. Kjo nuk kthehet mbrapa.'), yes: t('Po, fshije') },
};

function Actions({ member, isSuper, reload, onDeleted }: { member: MemberDetail; isSuper: boolean; reload: () => Promise<void>; onDeleted: () => Promise<void> }) {
  const navigate = useNavigate();
  const [asked, setAsked] = useState<Action | null>(null);

  const { busy, error, submit } = useSubmit(async () => {
    let say: string;
    if (asked === 'password') {
      const { error } = await supabase.auth.resetPasswordForEmail(member.email!, { redirectTo: linkTo('/fjalekalim-i-ri') });
      if (error) throw error;
      say = t('Email-i u dërgua.');
    } else if (asked === 'second_step') {
      await removeSecondStep(member.id);
      say = t('Hapi i dytë u hoq.');
    } else if (asked === 'delete') {
      await deleteMember(member.id);
      navigate('/admin/anetaret', { replace: true });
      toast({ look: 'saved', title: t('Llogaria u fshi') });
      return onDeleted();
    } else if (asked === 'block' || asked === 'unblock') {
      await setBlocked(member.id, asked === 'block');
      say = (asked === 'block' ? t('Llogaria u bllokua.') : t('Llogaria u zhbllokua.'));
    } else {
      await setAdmin(member.id, asked === 'make_admin');
      say = (asked === 'make_admin' ? t('Anëtari u bë admin.') : t('Anëtari nuk është më admin.'));
    }
    setAsked(null);
    await reload();
    toast({ look: 'saved', title: say, text: member.profile?.first_name ?? member.email ?? undefined });
  });

  // The database refuses the same things. An admin loses the role before being blocked or deleted.
  const actions: Action[] = [
    ...(member.email ? ['password' as const] : []),
    ...(isSuper && member.second_step ? ['second_step' as const] : []),
    ...(!member.role ? [member.blocked ? 'unblock' as const : 'block' as const] : []),
    ...(isSuper && !member.role && member.confirmed && !member.blocked ? ['make_admin' as const] : []),
    ...(isSuper && member.role === 'admin' ? ['remove_admin' as const] : []),
    ...(isSuper && !member.role ? ['delete' as const] : []),
  ];
  const danger = asked === 'delete' || asked === 'block';

  return (
    <section className="adm-actions" aria-label={t('Veprimet')}>
      {asked ? (
        <ConfirmBox label={texts[asked].button} no={t('Jo')} yes={busy ? t('Prit pak…') : texts[asked].yes} danger={danger} busy={busy} onNo={() => setAsked(null)} onYes={() => submit()}>
          <b>{texts[asked].question}</b> {texts[asked].note}
        </ConfirmBox>
      ) : (
        <div>
          <Link className="button button--accent" to={`/admin/mesazhet/${member.id}`}><AdminIcon name="chat" />{t('Shkruaji')}</Link>
          {actions.map((a) => <button key={a} type="button" className="button button--quiet" data-action={a} onClick={() => setAsked(a)}><AdminIcon name={texts[a].icon} />{texts[a].button}</button>)}
        </div>
      )}
      <FormError message={error} />
    </section>
  );
}
