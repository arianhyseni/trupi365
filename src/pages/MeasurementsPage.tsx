import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { agreeToMeasurements, deleteMeasurement, deleteMeasurements, saveMeasurement, useMeasurements, type Measurement } from '../account/measurements';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import tape from '../assets/objects/tape.webp';
import { ConfirmBox } from '../components/ConfirmBox';
import { Checkbox, FormError, FormPage } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { LineChart } from '../components/LineChart';
import { More } from '../components/More';
import { Poster } from '../components/Poster';
import { Rich } from '../components/Rich';
import { Tape } from '../components/Tape';
import { pages } from '../data/pages';
import { measuredParts, partInfo, type MeasuredPart } from '../data/measurements';
import { formatDate, todayIso } from '../lib/date';
import { formatNumber } from '../lib/text';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { offerUndo } from '../account/undo';
import { toast } from '../lib/toast';
import { t } from '../i18n';

/** Half a centimeter per mark. Finer numbers can be typed. */
const CM = { step: 0.5, min: 10, max: 250, long: 10 };

const cmText = (cm: number) => `${formatNumber(cm)}\u00a0cm`;

/** Centimeters as a number, or null when they can't be used. */
function parseCm(text: string): number | null {
  if (!/^\d{1,3}([.,]\d)?$/.test(text.trim())) return null;
  const cm = Number(text.trim().replace(',', '.'));
  return cm >= CM.min && cm <= CM.max ? cm : null;
}

export function MeasurementsPage() {
  const { account, error: accountError } = useAccount();
  const { measurements, error, reload } = useMeasurements();
  useSportColor(account?.profile?.sport);
  useRoom('progress');
  const problem = error ?? accountError;
  if (problem) return <LoadProblem title={t('Masat e trupit')} message={problem} />;
  if (!measurements || !account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!measurements.agreed) return <Consent reload={reload} />;
  return <Measures all={measurements.all} reload={reload} />;
}

function Consent({ reload }: { reload: () => Promise<void> }) {
  const userId = useUserId();
  const { busy, error, submit } = useSubmit(async () => {
    await agreeToMeasurements(userId);
    await reload();
  });
  return (
    <FormPage title={t('Masat e trupit')} back={pages.progress}>
      <p>{t('Mat belin, vithet ose krahun dhe shiko si ndryshojnë. Bëje vetëm nëse të ndihmon.')}</p>
      <form className="form" onSubmit={(event: FormEvent) => submit(event)}>
        <ul className="dots">
          <li>{t('Ruajmë vetëm centimetrat që shënon dhe datën.')}</li>
          <li>{t('Anëtarët e tjerë nuk i shohin dhe nuk shfaqen në panelin e administratorëve.')}</li>
          <li>{t('I fshin të gjitha kur të duash te kjo faqe.')}</li>
        </ul>
        <Checkbox required><Rich text="Pajtohem që Trupi365 t'i ruajë masat e trupit tim. <a>Si ruhen të dhënat</a>" tags={{ a: <Link to="/privatesia" target="_blank" /> }} /></Checkbox>
        <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po ruhet…') : t('Fillo')}</button>
        <FormError message={error} />
      </form>
    </FormPage>
  );
}

function Measures({ all, reload }: { all: Measurement[]; reload: () => Promise<void> }) {
  const [part, setPart] = useState<MeasuredPart>(() => all.at(-1)?.part ?? 'waist');
  return (
    <section className="report">
      <title>{t('Masat e trupit, Trupi365')}</title>
      <Poster title={t('Masat e trupit')} image={tape} className="report__poster measured__poster" size={[230, 480]} out={[66, 20]} back={pages.progress}>
        <p>{t('Çdo 2 deri 4 javë mjafton')}</p>
      </Poster>
      <div className="measured" role="group" aria-label={t('Cilën pjesë mate?')}>
        {measuredParts.map((id) => {
          const own = all.filter((m) => m.part === id);
          const change = own.length > 1 ? Math.round((own.at(-1)!.cm - own[0].cm) * 10) / 10 : 0;
          return (
            <button key={id} type="button" aria-pressed={id === part} onClick={() => setPart(id)}>
              <small>{partInfo[id].name}</small>
              <b>{own.length ? cmText(own.at(-1)!.cm) : '–'}</b>
              <span>{own.length > 1 ? `${change > 0 ? '+' : change < 0 ? '−' : ''}${cmText(Math.abs(change))}` : '\u00a0'}</span>
            </button>
          );
        })}
      </div>
      <OnePart key={part} part={part} own={all.filter((m) => m.part === part)} reload={reload} />
    </section>
  );
}

function OnePart({ part, own, reload }: { part: MeasuredPart; own: Measurement[]; reload: () => Promise<void> }) {
  const { name, how, start } = partInfo[part];
  const today = todayIso();
  const last = own.at(-1);
  const [text, setText] = useState(() => formatNumber(last?.cm ?? start));
  const [removing, setRemoving] = useState<Measurement | null>(null);
  const cm = parseCm(text);
  const isSaved = last?.measured_on === today && last.cm === cm;
  const save = useSubmit(async () => {
    if (cm === null) return;
    await saveMeasurement({ part, measured_on: today, cm });
    await reload();
  });
  const remove = useSubmit(async () => {
    await deleteMeasurement(removing!);
    await reload();
    setRemoving(null);
    offerUndo(t('Shënimi u fshi'), `${name}, ${cmText(removing!.cm)}`, () => saveMeasurement(removing!));
  });
  return (
    <div className="report__parts">
      <div className="report__part">
        <h2>{name}</h2>
        <p>{how}</p>
        <Tape scale={{ ...CM, start }} text={text} value={cm} unit="cm" label={`${name}, cm`} format={formatNumber} inputMode="decimal" wrong={cm === null} onChange={setText} />
        <button type="button" className="button button--accent" disabled={cm === null || save.busy || isSaved} onClick={() => save.submit()}>{save.busy ? t('Po ruhet…') : isSaved ? t('U ruajt për sot') : t('Ruaje për sot')}</button>
        <FormError message={save.error} />
      </div>
      <div className="report__part">
        {own.length > 0 ? <LineChart label={name} points={own.map((m) => ({ date: m.measured_on, value: m.cm }))} text={cmText} when={formatDate} /> : <p>{t('Shëno masën e parë. Vija fillon me të dytën.')}</p>}
        <div className="folds">
          {own.length > 0 && (
            <More title={t('Shënimet: {name}', { name: name.toLowerCase() })}>
              {removing && (
                <ConfirmBox label={t('Fshije shënimin')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setRemoving(null)} onYes={() => remove.submit()}>
                  <Rich text="<b>Ta fshijmë këtë shënim?</b> Pastaj ke pak sekonda për ta kthyer." />
                </ConfirmBox>
              )}
              <FormError message={remove.error} />
              <ul className="day-list">
                {[...own].reverse().map((m) => (
                  <li key={m.measured_on}>
                    <span>{cmText(m.cm)}<small>{formatDate(m.measured_on)}</small></span>
                    <button type="button" className="button button--quiet" aria-label={t('Fshije: {cm}, {date}', { cm: cmText(m.cm), date: formatDate(m.measured_on) })} onClick={() => setRemoving(m)}>{t('Fshije')}</button>
                  </li>
                ))}
              </ul>
            </More>
          )}
          <More title={t('Si të matesh saktë')}>
            <ul className="dots">
              <li>{t('Matu në të njëjtën kohë të ditës, para stërvitjes.')}</li>
              <li>{t('Metri rri drejt rreth trupit, i puthitur por pa e shtrënguar.')}</li>
              <li>{t('Krahun, kofshën dhe pulpën mati gjithmonë në të njëjtën anë.')}</li>
            </ul>
          </More>
          <More title={t('Masat e mia dhe privatësia')}><DeleteAll reload={reload} /></More>
        </div>
      </div>
    </div>
  );
}

function DeleteAll({ reload }: { reload: () => Promise<void> }) {
  const userId = useUserId();
  const [asking, setAsking] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    await deleteMeasurements(userId);
    await reload();
    toast({ look: 'saved', title: t('Të gjitha masat u fshinë') });
  });
  return (
    <>
      <p className="muted"><Rich text="Masat i përdorim vetëm për këtë faqe. Nuk e ndryshojnë programin tënd. <a>Si ruhen të dhënat</a>" tags={{ a: <Link to="/privatesia" /> }} /></p>
      {asking ? (
        <ConfirmBox label={t('Fshiji të gjitha masat')} no={t('Jo, mbaji')} yes={busy ? t('Po fshihen…') : t('Po, fshiji')} danger busy={busy} onNo={() => setAsking(false)} onYes={() => submit()}>
          <Rich text="<b>T'i fshijmë të gjitha masat dhe ta tërheqim pajtimin tënd?</b> Kjo nuk kthehet mbrapa." />
        </ConfirmBox>
      ) : <button type="button" className="button button--quiet" onClick={() => setAsking(true)}>{t('Fshiji të gjitha masat')}</button>}
      <FormError message={error} />
    </>
  );
}
