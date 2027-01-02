import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { useExerciseEdits } from '../account/exerciseEdits';
import { hasSavedSession } from '../account/supabase';
import dumbbells from '../assets/sports/fitness-alone.webp';
import { Icon } from '../components/Icon';
import { BodyMap } from '../components/BodyMap';
import { Choice, sexOptions } from '../components/Choice';
import { ExerciseArea, ExerciseCards } from '../components/ExerciseLibrary';
import { ExerciseNames } from '../components/ExerciseName';
import { FigurePlayer } from '../components/FigurePlayer';
import { PageHead } from '../components/PageHead';
import { ALL_EXERCISES, areaOf, areaPages } from '../data/bodyAreas';
import { exerciseDetails, type ExerciseDetail } from '../data/exerciseDetails';
import { groupNames } from '../data/exercises';
import { exerciseSteps } from '../data/exerciseSteps';
import { figures } from '../data/figures';
import { library, type LibraryExercise } from '../data/library';
import { levelsOf, type Sex } from '../data/muscles';
import { stepLines, withEdit } from '../lib/exerciseEdit';
import { muscleList } from '../lib/search';
import { useSportColor } from '../lib/useSportColor';
import { ExercisesPage } from './ExercisesPage';
import { NotFoundPage } from './NotFoundPage';
import { lang, t } from '../i18n';
import { Rich } from '../components/Rich';

/** Dumbbells had another Albanian name before, so some pages had another address. */
const newAddress = (slug: string) => slug
  .replace('doreza', 'pesha-dore').replace('dorez', 'peshe-dore')
  .replace('ne-aparat-hack', 'ne-pajisjen-hack').replace('me-ndihme-aparati', 'me-ndihmen-e-pajisjes').replace('aparat', 'pajisje').replace(/ne-smith$/, 'ne-pajisjen-smith');

export function ExercisePage() {
  const { slug = '' } = useParams();
  const edits = useExerciseEdits();
  const area = areaPages.find((a) => a.slug === slug);
  if (area) return <ExerciseArea key={area.id} area={area} />;
  if (ALL_EXERCISES.endsWith(`/${slug}`)) return <ExercisesPage all />;
  const exercise = library.find((e) => e.slug === slug);
  if (!exercise) {
    const renamed = newAddress(slug);
    const moved = library.find((e) => e.slug === renamed || e.otherSlug === slug);
    return moved ? <Navigate to={`/ushtrimet/${moved.slug}`} replace /> : <NotFoundPage />;
  }
  const edit = edits.get(exercise.id);
  const edited = stepLines(edit);
  return <ExerciseView key={slug} exercise={withEdit(exercise, edit)} detail={exerciseDetails[slug]} steps={edited.length > 0 ? edited : exerciseSteps[exercise.id] ?? []} />;
}

/** With the English name in brackets, because many people search for that one. */
const fullName = ({ name, english }: LibraryExercise) => (lang === 'en' || !english || name.includes('(') ? name : `${name} (${english.toLowerCase()})`);

/** The next exercises in the library that train the same muscle, so every exercise is linked from a few others. */
function useSimilar({ id, main }: LibraryExercise) {
  const edits = useExerciseEdits();
  const same = library.filter((e) => e.main[0] === main[0] && !edits.get(e.id)?.hidden);
  const at = same.findIndex((e) => e.id === id);
  return [...same.slice(at + 1), ...same.slice(0, Math.max(at, 0))].slice(0, 4).map((e) => withEdit(e, edits.get(e.id)));
}

/** On a phone one of these parts shows at a time. On a computer all of them show, one under the other. */
type Part = 'how' | 'mistakes' | 'switch';

/** Every exercise shows its movement and muscles. Steps from the admin panel replace the written ones. */
function ExerciseView({ exercise, detail, steps }: { exercise: LibraryExercise; detail?: ExerciseDetail; steps: string[] }) {
  const [sex, setSex] = useState<Sex>('f');
  // The moving figures are drawn in the fitness color.
  useSportColor('fitness');
  const figure = figures[exercise.id];
  const levels = levelsOf(exercise);
  const area = areaOf(exercise.main);
  const path = `/ushtrimet/${exercise.slug}`;
  const others = useSimilar(exercise);
  const [part, setPart] = useState<Part>('how');
  const parts = [
    ...(detail || steps.length > 0 ? [{ value: 'how' as Part, label: t('Si bëhet') }] : []),
    ...(detail ? [{ value: 'mistakes' as Part, label: t('Gabimet') }] : []),
    ...(detail || others.length > 0 ? [{ value: 'switch' as Part, label: t('Ndërro') }] : []),
  ];

  return (
    <>
      <PageHead
        title={t('{name}: si bëhet', { name: fullName(exercise) })}
        description={[`${fullName(exercise)}.`, exercise.main.length > 0 && t('Muskujt kryesorë: {muscles}.', { muscles: muscleList(exercise.main).toLowerCase() }), steps[0] ?? detail?.steps[0].text].filter(Boolean).join(' ')}
        path={path}
        otherPath={`/ushtrimet/${exercise.otherSlug}`}
        trail={[{ name: t('Ushtrimet'), path: '/ushtrimet' }, ...(area ? [{ name: area.title, path: `/ushtrimet/${area.slug}` }] : []), { name: exercise.name, path }]}
      />

      <section className="exercise-hero gutter">
        <div>
          <div className="exercise-hero__top">
            <Link className="button button--quiet button--small" to={area ? `/ushtrimet/${area.slug}` : '/ushtrimet'}><Icon name="back" />{area?.title ?? groupNames[exercise.group]}</Link>
            <h1><ExerciseNames {...exercise} /></h1>
            <ul><li>{detail?.equipment ?? exercise.equipment}</li>{detail && <li>{detail.audience}</li>}</ul>
          </div>
          <div className="exercise-hero__columns">
            {figure && <FigurePlayer figure={figure} name={exercise.name} phaseNames={detail?.phaseNames} />}
            <div className="exercise-muscles">
              <h2>{t('Muskujt që punojnë')}</h2>
              <div className="body-pair">
                <BodyMap sex={sex} side="front" levels={levels} />
                <BodyMap sex={sex} side="back" levels={levels} />
              </div>
              <div>
                {exercise.main.length > 0 && <p><b className="accent-text">{t('Kryesorët:')}</b> {muscleList(exercise.main).toLowerCase()}</p>}
                {exercise.helping.length > 0 && <p><b>{t('Ndihmës:')}</b> {muscleList(exercise.helping).toLowerCase()}</p>}
                <Choice hideLabel label={t('Trupi')} options={sexOptions} value={sex} onChange={setSex} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="exercise-parts" data-part={parts.length > 1 ? part : undefined}>
        {parts.length > 1 && <div className="exercise-parts__switch gutter"><Choice hideLabel label={t('Pjesët e ushtrimit')} options={parts} value={part} onChange={setPart} /></div>}
        {detail ? <Details detail={detail} steps={steps} /> : steps.length > 0 && (
          <section className="section gutter" data-of="how"><div className="container"><Steps steps={steps} /></div></section>
        )}
        {!detail && <Invite />}

        {others.length > 0 && (
          <section className="week-part similar" data-of="switch">
            <h2 className="title">{t('Ushtrime të ngjashme')}</h2>
            <ExerciseCards exercises={others} />
          </section>
        )}
      </div>
    </>
  );
}

/** Many people come to an exercise from a search and don't know that the site also makes a program. */
function Invite() {
  const { status } = useAuth();
  if (status !== 'out' && (status !== 'loading' || hasSavedSession())) return null;
  return (
    <section className="gutter">
      <div className="invite container">
        <img src={dumbbells} alt="" width="560" height="560" loading="lazy" />
        <div>
          <h2>{t('Sa seri, sa peshë dhe kur?')}</h2>
          <p>{t('Ta bëjmë programin sipas moshës, nivelit dhe qëllimit tënd.')}</p>
        </div>
        <Link className="button button--accent button--big" to="/regjistrohu">{t('Merr programin tënd falas')}</Link>
      </div>
    </section>
  );
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <>
      <h2 className="title">{t('Si bëhet')}</h2>
      <ol className="steps">{steps.map((text, i) => <li key={i}><div>{text}</div></li>)}</ol>
    </>
  );
}

function Details({ detail, steps }: { detail: ExerciseDetail; steps: string[] }) {
  const [level, setLevel] = useState(0);
  const dose = detail.doses[level];
  return (
    <>
      <section className="section gutter" data-of="how">
        <div className="container columns">
          <div className="columns__wide">
            {steps.length > 0 ? <Steps steps={steps} /> : (
              <>
                <h2 className="title">{t('Si bëhet')}</h2>
                <ol className="steps">
                  {detail.steps.map((s) => <li key={s.title}><div><h3>{s.title}</h3><p>{s.text}</p></div></li>)}
                </ol>
              </>
            )}
          </div>
          <div>
            <h2 className="title">{t('Sa duhet të bësh')}</h2>
            <Choice hideLabel label={t('Niveli')} options={detail.doses.map((d, value) => ({ value, label: d.level }))} value={level} onChange={setLevel} />
            <div className="dose" aria-live="polite">
              <b>{dose.dose}</b>
              <p>{dose.note}</p>
              <p><Rich text={'Pushim mes serive: <b>{rest}</b>'} values={{ rest: dose.rest }} tags={{ b: <strong /> }} /></p>
            </div>
            <p>{detail.effort}</p>
          </div>
        </div>
      </section>
      <Invite />

      <section className="section gutter" data-of="mistakes">
        <div className="container">
          <h2 className="title">{t('Tri gabimet që shohim më shpesh')}</h2>
          <ul className="mistakes">
            {detail.mistakes.map((m) => <li key={m.title}><h3>{m.title}</h3><p><b className="accent-text">{t('Rregullo:')}</b> {m.fix}</p></li>)}
          </ul>
        </div>
      </section>

      {/* Shown with every part, because it is about safety. */}
      <section className="exercise-stop gutter">
        <div className="container">
          <p className="lead"><Rich text="<b>Nëse ndien dhimbje të mprehtë, ndalo.</b> Lodhja e muskulit është normale, dhimbja në gju ose në shpinë jo. Nëse vazhdon, shko te mjeku." /></p>
        </div>
      </section>

      <section className="section gutter" data-of="switch">
        <div className="container">
          <h2 className="title">{t('Nuk të përshtatet? Ndërroje')}</h2>
          <ul className="swaps">
            {detail.swaps.map((s) => <li key={s.kind}><b className="accent-text">{s.kind}</b><div><h3>{s.name}</h3><p>{s.text}</p></div></li>)}
          </ul>
        </div>
      </section>
    </>
  );
}
