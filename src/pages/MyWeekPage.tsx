import { useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { deleteAccount, deleteHealth } from '../account/data';
import { goals, labelOf, soreAreas, sports, type SavedHealth } from '../account/options';
import { supabase } from '../account/supabase';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { FormError, FormPage } from '../components/FormParts';
import { WeekView } from '../components/WeekView';
import { placeOptions } from '../data/plans';
import { useSportColor } from '../lib/useSportColor';

const formatDate = (date: string) => date.split('-').reverse().join('.');

export function MyWeekPage() {
  const { account, error, reload } = useAccount();
  useSportColor(account?.profile?.sport);
  // The sport chosen on the first page, on its way to the questions.
  const { state } = useLocation();
  if (error) return <FormPage title="Java ime"><FormError message={error} /></FormPage>;
  if (!account) return <p className="page-status" role="status">Po hapet…</p>;

  const { profile, health } = account;
  if (!profile) return <Navigate to="/fillimi" replace state={state} />;

  return (
    <>
      <title>Java ime, Trupi365</title>
      <HealthNotice health={health} />
      <WeekView sex={profile.sex} place={profile.place} days={profile.days_per_week}>
        <h1 className="title">Java jote, {profile.first_name}</h1>
      </WeekView>
      <section className="gutter">
        <div className="container card">
          <h2>Përgjigjet e tua</h2>
          <dl className="facts">
            <div><dt>Sporti</dt><dd>{profile.sport ? labelOf(sports, profile.sport) : <Link to="/fillimi" state={state}>Zgjidh sportin</Link>}</dd></div>
            <div><dt>Qëllimi</dt><dd>{labelOf(goals, profile.goal)}{profile.target_date && `, deri më ${formatDate(profile.target_date)}`}</dd></div>
            <div><dt>Vendi</dt><dd>{labelOf(placeOptions, profile.place)}</dd></div>
            <div><dt>Koha</dt><dd>{profile.days_per_week} ditë në javë, {profile.minutes} minuta</dd></div>
          </dl>
          <Link className="button button--quiet" to="/fillimi">Ndrysho përgjigjet</Link>
        </div>
      </section>
      <AccountSettings hasHealth={health !== null} onHealthDeleted={reload} />
    </>
  );
}

function HealthNotice({ health }: { health: SavedHealth | null }) {
  if (!health) {
    return (
      <Notice>
        <p><b>Nuk ke përgjigje për shëndetin.</b> Nëse ke sëmundje, dhimbje ose je shtatzënë, pyet mjekun para se të fillosh. <Link to="/fillimi">Hap pyetjet</Link></p>
      </Notice>
    );
  }
  if (!health.needs_doctor && health.sore_areas.length === 0) return null;
  const areas = health.sore_areas.map((a) => labelOf(soreAreas, a).toLowerCase()).join(', ');
  return (
    <Notice>
      {health.needs_doctor && (
        <p><b>Fol me mjekun para se të fillosh.</b> Sipas përgjigjeve të tua, duhet ta pyesësh mjekun nëse kjo stërvitje është e sigurt për ty.</p>
      )}
      {areas && <p><b>Ke shënuar dhimbje: {areas}.</b> Java nuk përshtatet ende vetvetiu, prandaj lëri ushtrimet që të shkaktojnë dhimbje.</p>}
    </Notice>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <div className="gutter"><div className="notice container">{children}</div></div>;
}

function AccountSettings({ hasHealth, onHealthDeleted }: { hasHealth: boolean; onHealthDeleted: () => Promise<void> }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState<'health' | 'account' | null>(null);

  const signOut = useSubmit(async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  });
  const remove = useSubmit(async () => {
    if (confirming === 'health' && user) {
      await deleteHealth(user.id);
      await onHealthDeleted();
    } else if (confirming === 'account') {
      await deleteAccount();
      navigate('/', { replace: true });
    }
    setConfirming(null);
  });

  return (
    <section className="section gutter">
      <div className="container">
        <h2 className="title">Llogaria</h2>
        <p className="lead">Ke hyrë si <b>{user?.email}</b>.</p>
        {confirming ? (
          <div className="confirm" role="group" aria-label="Konfirmo fshirjen">
            <p>
              <b>{confirming === 'health' ? 'T\'i fshijmë përgjigjet për shëndetin?' : 'Ta fshijmë llogarinë dhe të gjitha të dhënat e tua?'}</b> Kjo nuk kthehet mbrapa.
            </p>
            <div className="form__buttons">
              <button type="button" className="button button--quiet" autoFocus onClick={() => setConfirming(null)}>Jo, mbaji</button>
              <button type="button" className="button button--danger" disabled={remove.busy} onClick={() => remove.submit()}>{remove.busy ? 'Po fshihet…' : 'Po, fshiji'}</button>
            </div>
          </div>
        ) : (
          <div className="form__buttons">
            <button type="button" className="button button--quiet" disabled={signOut.busy} onClick={() => signOut.submit()}>Dil</button>
            {hasHealth && <button type="button" className="button button--quiet" onClick={() => setConfirming('health')}>Fshi përgjigjet për shëndetin</button>}
            <button type="button" className="button button--quiet" onClick={() => setConfirming('account')}>Fshi llogarinë</button>
          </div>
        )}
        <FormError message={remove.error ?? signOut.error} />
      </div>
    </section>
  );
}
