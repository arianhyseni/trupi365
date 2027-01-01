import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import plate from '../assets/bar/plate.webp';
import medal from '../assets/objects/medal.webp';
import program from '../assets/objects/program.webp';
import { deleteProgramWithUndo, nowTraining, saveOwnProgram, trainWith, type Account } from '../account/data';
import { keepOwnDraft, readOwnDraft, type OwnDraft } from '../account/ownDraft';
import { errorMessage } from '../account/messages';
import type { Profile } from '../account/options';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { useWorkouts } from '../account/workouts';
import { ConfirmBox } from '../components/ConfirmBox';
import { FormError } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { Icon } from '../components/Icon';
import { padIcons } from '../components/Pad';
import { Pic, PicLink } from '../components/Pic';
import { PlanStrip } from '../components/PlanStrip';
import { ProgramNameSheet } from '../components/PlanSheets';
import { Poster } from '../components/Poster';
import { Rich } from '../components/Rich';
import { Sheet } from '../components/Sheet';
import { shortWeekdays } from '../data/plans';
import { sportLooks } from '../data/sportLooks';
import { todayIso } from '../lib/date';
import { phaseNames, planWeekOf } from '../lib/ownPlan';
import { LONGEST_NAME, MY_EXERCISES, programName, type OwnProgram } from '../lib/ownProgram';
import { fiveByFive } from '../lib/ownTemplates';
import { stageOf } from '../lib/program';
import type { Training } from '../lib/progress';
import { copyOfWeek } from '../lib/siteWeek';
import { trainingDaysOf } from '../lib/trainingDays';
import { useSportColor } from '../lib/useSportColor';
import { mayTrain } from '../lib/week';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { NEW_PROGRAM, foldersOf } from './OwnProgramPage';

export function ProgramsPage() {
  const { account, error, reload } = useAccount({ remembered: true });
  const history = useWorkouts({ remembered: true });
  useSportColor(account?.profile?.sport);
  const problem = error ?? history.error;
  if (problem) return <LoadProblem title={t('Programet e mia')} message={problem} />;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!account.profile) return <Navigate to="/fillimi" replace />;
  if (!mayTrain(account.health)) return <Navigate to="/java-ime" replace />;
  return <Programs account={account} profile={account.profile} training={{ today: todayIso(), workouts: history.workouts }} reload={reload} />;
}

function Programs({ account, profile, training, reload }: { account: Account; profile: Profile; training: Training; reload: () => Promise<void> }) {
  const userId = useUserId();
  const navigate = useNavigate();
  const { health, programs, own, maxes } = account;
  const [unsaved, setUnsaved] = useState(() => readOwnDraft(userId, null));
  /** Asks what to do with the unsaved program before another one takes its place. */
  const [next, setNext] = useState<Partial<OwnDraft> | null>(null);
  const [more, setMore] = useState<string | null>(null);

  const stage = stageOf(profile, health, training);
  const copy = copyOfWeek(profile, health, training);
  const five = fiveByFive(stage, health, maxes);
  const folders = foldersOf(programs);
  const groups = [...folders, ''].map((folder) => ({ folder, programs: programs.filter((p) => p.folder === folder) })).filter((g) => g.programs.length);
  const chosen = programs.find((p) => p.id === more);

  const open = (template: Partial<OwnDraft>) => navigate(`/programi-im/${NEW_PROGRAM}`, { state: { template } });
  const begin = (template: Partial<OwnDraft>) => (unsaved ? setNext(template) : open(template));
  const drop = () => { keepOwnDraft(userId, null, null); setUnsaved(null); };

  return (
    <section className="programs">
      <title>{t('{name}, Trupi365', { name: t('Programet e mia') })}</title>
      <Poster title={t('Programet e mia')} image={program} size={[300, 620]} out={[90, -40]}>
        <p>{own ? programName(own) : 'Trupi365'}</p>
      </Poster>
      <div className="week-part">
        <ul className="programs__list">
          <Card name="Trupi365" days={trainingDaysOf(profile)} meta={t('Programi i faqes, sipas përgjigjeve të tua')} used={!own} onUsed={reload} id={null} />
          {unsaved && (
            <li className="program-card">
              <div><b>{programName(unsaved)}</b><small>{t('Nuk është ruajtur ende')}</small></div>
              <Days days={unsaved.days.map((d) => d.day)} />
              <div className="program-card__do">
                <button type="button" className="button button--quiet" onClick={drop}>{t('Hidhe')}</button>
                <Link className="button button--accent" to={`/programi-im/${NEW_PROGRAM}`}>{t('Vazhdo')}</Link>
              </div>
            </li>
          )}
        </ul>
        {groups.map(({ folder, programs: inside }) => (
          <section key={folder} aria-label={folder || t('Pa dosje')}>
            {folders.length > 0 && <h2 className="programs__folder"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 13a4 4 0 0 1 4-4h9l5 6h16a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z" /></svg>{folder || t('Pa dosje')}</h2>}
            <ul className="programs__list">
              {inside.map((p) => <Card key={p.id} id={p.id} name={programName(p)} days={p.days.map((d) => d.day)} meta={metaOf(p, training.today)} used={p.in_use} program={p} onUsed={reload} onMore={() => setMore(p.id)} />)}
            </ul>
          </section>
        ))}
        <h2 className="programs__new">{t('Programe të reja')}</h2>
        <div className="pics">
          {copy.length > 0 && <Pic colors="own" image={program} size={240} label={t('Kopjo')} title={t('Nis nga java ime')} onClick={() => begin({ days: copy })} />}
          <Pic colors="own" image={sportLooks.other.alone} size={210} label={t('Bosh')} title={t('Nis nga e para')} onClick={() => begin({})} />
          {five && <Pic colors="own" image={plate} size={170} label={t('Forcë, 3 ditë')} title="5×5" onClick={() => begin(five)} />}
          <PicLink colors="own" image={medal} size={190} label={t('Tri ngritjet')} title={t('Powerlifting')} to="/forca" />
          <PicLink colors="own" image={sportLooks.fitness.alone} size={220} label={t('Krijo')} title={t('Ushtrimet e mia')} to={MY_EXERCISES} />
        </div>
      </div>

      {next && (
        <Sheet title={t('Një program pret')} onClose={() => setNext(null)}>
          <p>{t('"{name}" nuk është ruajtur ende. Nëse nis një tjetër, ai humbet.', { name: programName(unsaved!) })}</p>
          <div className="form__buttons">
            <button type="button" className="button button--quiet" onClick={() => { drop(); open(next); }}>{t('Nis tjetrin')}</button>
            <Link className="button button--accent" to={`/programi-im/${NEW_PROGRAM}`}>{t('Vazhdo të parin')}</Link>
          </div>
        </Sheet>
      )}
      {chosen && <MoreSheet key={chosen.id} program={chosen} folders={folders} reload={reload} onClose={() => setMore(null)} />}
    </section>
  );
}

/** "3 ditë · Java 2 nga 10 · Forcë". */
function metaOf({ days, plan, started_on }: OwnProgram, today: string): string {
  const now = planWeekOf(plan, started_on, today);
  return [t('{count} ditë', { count: days.length }), now === 'over' ? t('Plani mbaroi') : now && (started_on ? `${t('Java {week} nga {weeks}', { week: now.week, weeks: now.weeks })} · ${phaseNames[now.phase.kind]}` : t('{weeks} javë', { weeks: now.weeks }))].filter(Boolean).join(' · ');
}

const Days = ({ days }: { days: number[] }) => (
  <div className="program-card__days" aria-hidden="true">{shortWeekdays.map((name, i) => <i key={name} data-on={days.includes(i)}>{name}</i>)}</div>
);

interface CardProps {
  /** Null for the program of the site. */
  id: string | null;
  name: string;
  meta: string;
  days: number[];
  used: boolean;
  program?: OwnProgram;
  onUsed: () => Promise<void>;
  onMore?: () => void;
}

function Card({ id, name, meta, days, used, program: own, onUsed, onMore }: CardProps) {
  const use = useSubmit(async () => { await trainWith(id); await onUsed(); nowTraining(name); });
  return (
    <li className="program-card" data-used={used}>
      <div><b>{name}</b><small>{meta}</small></div>
      <Days days={days} />
      {own?.plan && own.plan.phases.length > 0 && <PlanStrip plan={own.plan} now={own.started_on ? planWeekOf(own.plan, own.started_on, todayIso()) : null} />}
      <div className="program-card__do">
        {used ? <span className="program-card__used"><Icon name="check" />{t('Në përdorim')}</span>
          : <button type="button" className="button button--accent" disabled={use.busy} aria-label={t('Përdore: {name}', { name })} onClick={() => use.submit()}>{use.busy ? t('Po ruhet…') : t('Përdore')}</button>}
        {id && <Link className="button button--quiet" to={`/programi-im/${id}`} aria-label={t('Ndrysho: {name}', { name })}>{t('Ndrysho')}</Link>}
        {onMore && <button type="button" className="button button--quiet program-card__more" aria-haspopup="dialog" aria-label={t('Më shumë: {name}', { name })} onClick={onMore}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" /></svg></button>}
      </div>
      <FormError message={use.error} />
    </li>
  );
}

/** One task at a time, chosen when a button is pressed. */
function useSubmitWith(action: (task: () => Promise<unknown>, says?: string) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (task: () => Promise<unknown>, says?: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action(task, says);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };
  return { busy, error, submit };
}

/** What else can be done with a saved program. */
function MoreSheet({ program: own, folders, reload, onClose }: { program: OwnProgram; folders: string[]; reload: () => Promise<void>; onClose: () => void }) {
  const [asking, setAsking] = useState<'name' | 'delete' | null>(null);
  const { name, folder, days, plan } = own;
  const does = useSubmitWith(async (task, says) => {
    await task();
    await reload();
    onClose();
    if (says) toast({ look: 'saved', title: says });
  });
  if (asking === 'name') return <ProgramNameSheet name={name} folder={folder} folders={folders} busy={does.busy} onClose={onClose} onSave={(newName, newFolder) => does.submit(() => saveOwnProgram(own.id, { name: newName, folder: newFolder }), t('U ruajt'))} />;
  return (
    <Sheet title={programName(own)} onClose={onClose}>
      {asking === 'delete' ? (
        <ConfirmBox label={t('Fshije programin')} no={t('Jo, mbaje')} yes={does.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={does.busy} onNo={() => setAsking(null)} onYes={() => does.submit(() => deleteProgramWithUndo(own))}>
          <Rich text="<b>Ta fshijmë këtë program?</b> Stërvitjet e bëra mbeten te kalendari." />
        </ConfirmBox>
      ) : (
        <div className="program-more">
          <button type="button" onClick={() => setAsking('name')}><svg viewBox="0 0 48 48" aria-hidden="true"><path d={padIcons.pen} /></svg>{t('Emri dhe dosja')}</button>
          <button type="button" disabled={does.busy} onClick={() => does.submit(() => saveOwnProgram(null, { name: t('{name}, kopje', { name: programName(own) }).slice(0, LONGEST_NAME), folder, days, plan }), t('Kopja u ruajt'))}><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 16h24v24H16zM32 16V8H8v24h8" /></svg>{t('Bëj një kopje')}</button>
          {own.in_use && plan && plan.phases.length > 0 && <button type="button" disabled={does.busy} onClick={() => does.submit(() => saveOwnProgram(own.id, { started_on: todayIso() }), t('Plani nisi nga java 1'))}><svg viewBox="0 0 48 48" aria-hidden="true"><path d={padIcons.undo} /></svg>{t('Nise nga java 1')}</button>}
          <button type="button" onClick={() => setAsking('delete')}><svg viewBox="0 0 48 48" aria-hidden="true"><path d={padIcons.minus} /></svg>{t('Fshije programin')}</button>
        </div>
      )}
      <FormError message={does.error} />
    </Sheet>
  );
}
