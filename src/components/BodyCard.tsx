import { useState, type FormEvent } from 'react';
import { useAuth } from '../account/AuthProvider';
import { saveBody } from '../account/data';
import { labelOf, type Profile } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { bodyText, readBody } from '../lib/body';
import { formatNumber } from '../lib/text';
import { BodyFields } from './BodyFields';
import { sexOptions } from './Choice';
import { Fold } from './Fold';
import { FormError } from './FormParts';

/** Gender, height and weight, which members can change without going through all the questions. */
export function BodyCard({ profile, onSaved }: { profile: Profile; onSaved: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const sex = labelOf(sexOptions, profile.sex);
  const height = profile.height_cm === null ? null : `${profile.height_cm} cm`;
  const weight = profile.weight_kg === null ? null : `${formatNumber(profile.weight_kg)} kg`;
  return (
    <Fold title="Trupi yt" note={[sex, height, weight].filter(Boolean).join(', ')}>
      {editing ? (
        <BodyForm profile={profile} onSaved={onSaved} onClose={() => setEditing(false)} />
      ) : (
        <>
          <dl className="facts">
            <div><dt>Gjinia</dt><dd>{sex}</dd></div>
            <div><dt>Gjatësia</dt><dd>{height ?? 'E pashënuar'}</dd></div>
            <div><dt>Pesha</dt><dd>{weight ?? 'E pashënuar'}</dd></div>
          </dl>
          <button type="button" className="button button--quiet" onClick={() => setEditing(true)}>Ndrysho të dhënat</button>
        </>
      )}
    </Fold>
  );
}

function BodyForm({ profile, onSaved, onClose }: { profile: Profile; onSaved: () => Promise<void>; onClose: () => void }) {
  const { user } = useAuth();
  const [sex, setSex] = useState(profile.sex);
  const [text, setText] = useState(() => bodyText(profile));
  const [problem, setProblem] = useState<string | null>(null);

  const { busy, error, submit } = useSubmit(async () => {
    const body = readBody(sex, text);
    if ('problem' in body || !user) return;
    await saveBody(user.id, body);
    await onSaved();
    onClose();
  });

  const save = (event: FormEvent) => {
    event.preventDefault();
    const body = readBody(sex, text);
    setProblem('problem' in body ? body.problem : null);
    if (!('problem' in body)) submit();
  };

  return (
    <form className="form body-form" onSubmit={save}>
      <BodyFields sex={sex} text={text} onSex={setSex} onText={setText} />
      <FormError message={problem ?? error} />
      <div className="form__buttons">
        <button type="button" className="button button--quiet" onClick={onClose}>Anulo</button>
        <button className="button button--accent" disabled={busy}>{busy ? 'Po ruhet…' : 'Ruaj'}</button>
      </div>
    </form>
  );
}
