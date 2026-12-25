import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { goals, labelOf, levels, sports } from '../account/options';
import { supabase } from '../account/supabase';
import { useSubmit } from '../account/useSubmit';
import { ConfirmBox } from '../components/ConfirmBox';
import { FormError } from '../components/FormParts';
import { placeOptions } from '../data/plans';
import { formatDate } from '../lib/date';
import { AdminPage } from './AdminPages';
import { deleteMember, loadMember, setAdmin, setBlocked, type MemberDetail } from './data';
import { formatDay } from './format';
import { useLoad } from './useLoad';

export function MemberPage({ isSuper }: { isSuper: boolean }) {
  const { id = '' } = useParams();
  const { data: member, error, reload } = useLoad(() => loadMember(id), id);
  if (member === undefined) return <AdminPage title="Anëtari" error={error} loading />;
  if (member === null) return <AdminPage title="Anëtari"><p className="lead">Kjo llogari nuk ekziston më. <Link to="/admin/anetaret">Kthehu te anëtarët</Link></p></AdminPage>;

  const { profile } = member;
  const facts = [
    { label: 'Email', value: `${member.email ?? 'Pa email'}${member.confirmed ? '' : ' (i pakonfirmuar)'}` },
    { label: 'Regjistruar', value: formatDay(member.created_at) },
    ...(profile ? [
      { label: 'Sporti', value: profile.sport ? labelOf(sports, profile.sport) : 'Pa zgjedhur' },
      { label: 'Qëllimi', value: labelOf(goals, profile.goal) + (profile.target_date ? `, deri më ${formatDate(profile.target_date)}` : '') },
      { label: 'Përvoja', value: labelOf(levels, profile.level) },
      { label: 'Vendi', value: labelOf(placeOptions, profile.place) },
      { label: 'Koha', value: `${profile.days_per_week} ditë në javë, ${profile.minutes} minuta` },
    ] : []),
  ];

  return (
    <AdminPage title={profile?.first_name ?? 'Pa emër'} error={error}>
      {(member.blocked || member.role) && (
        <p className="admin__tags">
          {member.blocked && <span className="tag tag--warn">I bllokuar</span>}
          {member.role && <span className="tag">{member.role === 'super' ? 'Super admin' : 'Admin'}</span>}
        </p>
      )}
      <div className="admin__columns">
        <section className="card">
          <h2>Llogaria</h2>
          <dl className="facts admin__facts">{facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
          {!profile && <p>Nuk i ka plotësuar ende përgjigjet.</p>}
          <p>Përgjigjet për shëndetin nuk shfaqen këtu, sepse anëtari i ka dhënë vetëm për programin e vet.</p>
        </section>
        <section className="card">
          <h2>Stërvitjet</h2>
          <p>{member.workout_count === 0 ? 'Asnjë stërvitje e shënuar.' : `${member.workout_count} gjithsej${member.workout_count > member.workouts.length ? `, këto janë ${member.workouts.length} të fundit` : ''}.`}</p>
          <ul className="day-list">
            {member.workouts.map((w) => <li key={w.id}><span><b>{w.name}</b><small>{formatDate(w.performed_on)}</small></span>{w.minutes && <b>{w.minutes} min</b>}</li>)}
          </ul>
        </section>
      </div>
      <Actions member={member} isSuper={isSuper} reload={reload} />
    </AdminPage>
  );
}

type Action = 'password' | 'block' | 'unblock' | 'make_admin' | 'remove_admin' | 'delete';

const texts: Record<Action, { button: string; question: string; note: string; yes: string }> = {
  password: { button: 'Dërgo email për fjalëkalim të ri', question: 'T\'i dërgojmë anëtarit email për fjalëkalim të ri?', note: 'Fjalëkalimi i tanishëm punon derisa ta ndryshojë.', yes: 'Po, dërgoje' },
  block: { button: 'Blloko', question: 'Ta bllokojmë këtë llogari?', note: 'Anëtari nuk mund të hyjë më. Nëse është i hyrë tani, kjo mund të zgjasë deri në një orë. Të dhënat ruhen.', yes: 'Po, bllokoje' },
  unblock: { button: 'Zhblloko', question: 'Ta zhbllokojmë këtë llogari?', note: 'Anëtari mund të hyjë përsëri me të njëjtat të dhëna.', yes: 'Po, zhbllokoje' },
  make_admin: { button: 'Bëje admin', question: 'Ta bëjmë admin?', note: 'Do t\'i shohë të gjithë anëtarët dhe mund t\'i bllokojë, t\'i ndryshojë ushtrimet dhe njoftimin.', yes: 'Po, bëje admin' },
  remove_admin: { button: 'Hiqe si admin', question: 'T\'ia heqim të drejtat e adminit?', note: 'Llogaria mbetet si anëtar i zakonshëm.', yes: 'Po, hiqja' },
  delete: { button: 'Fshi llogarinë', question: 'Ta fshijmë llogarinë me të gjitha të dhënat?', note: 'Përgjigjet dhe stërvitjet fshihen bashkë me të. Kjo nuk kthehet mbrapa.', yes: 'Po, fshije' },
};

function Actions({ member, isSuper, reload }: { member: MemberDetail; isSuper: boolean; reload: () => Promise<void> }) {
  const navigate = useNavigate();
  const [asked, setAsked] = useState<Action | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const { busy, error, submit } = useSubmit(async () => {
    if (asked === 'password') {
      const { error } = await supabase.auth.resetPasswordForEmail(member.email!, { redirectTo: `${location.origin}/fjalekalim-i-ri` });
      if (error) throw error;
      setDone('Email-i u dërgua.');
    } else if (asked === 'delete') {
      await deleteMember(member.id);
      return navigate('/admin/anetaret', { replace: true });
    } else if (asked === 'block' || asked === 'unblock') {
      await setBlocked(member.id, asked === 'block');
      setDone(asked === 'block' ? 'Llogaria u bllokua.' : 'Llogaria u zhbllokua.');
    } else {
      await setAdmin(member.id, asked === 'make_admin');
      setDone(asked === 'make_admin' ? 'Anëtari u bë admin.' : 'Anëtari nuk është më admin.');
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
      <h2>Veprimet</h2>
      <p role="status">{done}</p>
      {asked ? (
        <ConfirmBox label={texts[asked].button} no="Jo" yes={busy ? 'Prit pak…' : texts[asked].yes} danger={danger} busy={busy} onNo={() => setAsked(null)} onYes={() => submit()}>
          <b>{texts[asked].question}</b> {texts[asked].note}
        </ConfirmBox>
      ) : (
        <div className="form__buttons">
          {actions.map((a) => <button key={a} type="button" className="button button--quiet" onClick={() => { setDone(null); setAsked(a); }}>{texts[a].button}</button>)}
        </div>
      )}
      <FormError message={error} />
    </section>
  );
}
