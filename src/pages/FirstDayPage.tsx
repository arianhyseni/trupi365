import { Link, Navigate } from 'react-router';
import { useAccount } from '../account/useAccount';
import { useWorkouts } from '../account/workouts';
import bag from '../assets/objects/gym-bag.webp';
import bottle from '../assets/objects/gym-bottle.webp';
import clothes from '../assets/objects/gym-clothes.webp';
import lock from '../assets/objects/gym-lock.webp';
import towel from '../assets/objects/gym-towel.webp';
import { FormError, FormPage } from '../components/FormParts';
import { More } from '../components/More';
import { Poster } from '../components/Poster';
import { StopSigns } from '../components/StopSigns';
import { warmUpMinutes } from '../data/fitnessProgram';
import { t } from '../i18n';
import { todayIso } from '../lib/date';
import { firstWeight } from '../lib/effort';
import { stageOf } from '../lib/program';
import { mayTrain } from '../lib/week';

const things = [
  { image: clothes, name: t('Rroba të rehatshme'), text: t('Nuk duhet të jenë të reja. Merr edhe atlete që nuk rrëshqasin.') },
  { image: bottle, name: t('Ujë'), text: t('Pi pak mes ushtrimeve.') },
  { image: towel, name: t('Peshqir'), text: t('Shtroje mbi stol dhe mbi pajisje.') },
  { image: lock, name: t('Dry'), text: t('Për dollapin me gjërat e tua.') },
];

/** What to expect on the first day at the gym, for members who have never trained in one. */
export function FirstDayPage() {
  const { account, error } = useAccount({ remembered: true });
  const history = useWorkouts({ remembered: true });
  const title = t('Dita e parë në palestër');
  const problem = error ?? history.error;
  if (problem) return <FormPage title={title}><FormError message={problem} /></FormPage>;
  if (!account || !history.workouts) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { profile, health } = account;
  // My week says what comes first: the questions or the doctor.
  if (!profile || !mayTrain(health)) return <Navigate to="/java-ime" replace />;

  const steps = [
    { name: t('Paraqitu te recepsioni'), text: t('Thuaj se është dita jote e parë. Kërko të të tregojnë dollapët, sallën dhe pajisjet.') },
    { name: t('Ngrohu {minutes} minuta', { minutes: warmUpMinutes[profile.minutes] }), text: t('Lëviz lehtë, për shembull ec ngadalë në shirit vrapimi.') },
    { name: t('Hape stërvitjen në telefon'), text: t('Te "Java ime" shtyp "Fillo stërvitjen". Faqja të tregon çdo ushtrim, një nga një.') },
    { name: t('Zgjidh peshën'), text: firstWeight(stageOf(profile, health, { today: todayIso(), workouts: history.workouts })) },
  ];
  return (
    <section className="first-day">
      <title>{t('Dita e parë në palestër, Trupi365')}</title>
      <Poster title={title} image={bag} size={[290, 560]} out={[0, 20]} className="first-day__poster">
        <p>{t('Çfarë të veshësh, çfarë të marrësh dhe ku ta nisësh.')}</p>
      </Poster>
      <div className="week-part">
        <h2>{t('Merr me vete')}</h2>
        <ul className="first-day__things">
          {things.map(({ image, name, text }) => <li key={name}><img src={image} alt="" loading="lazy" /><b>{name}</b><p>{text}</p></li>)}
        </ul>
        <div className="first-day__grid">
          <div>
            <h2>{t('Ku ta nisësh')}</h2>
            <ol className="first-day__steps">
              {steps.map(({ name, text }) => <li key={name}><b>{name}</b><p>{text}</p></li>)}
            </ol>
          </div>
          <div className="first-day__side">
            <div className="first-day__calm">
              <h2>{t('Mos u krahaso me të tjerët')}</h2>
              <p>{t('Edhe më të fortët në sallë kanë pasur një ditë të parë. Krahasohu vetëm me veten e javës së kaluar.')}</p>
            </div>
            <div className="folds folds--cards">
              <More title={t('Nuk e di si punon një pajisje?')}><p>{t('Pyet stafin. Të gjithë pyesin në fillim, dhe për këtë janë aty.')}</p></More>
              <More title={t('Pajisja është e zënë?')}><p>{t('Pyet nëse mund ta përdorni me radhë, ose prit pak. Pushimi mes serive është i shkurtër.')}</p></More>
              <More title={t('Para se të largohesh')}><p>{t('Fshije pajisjen me peshqir dhe ktheji peshat në vend.')}</p></More>
            </div>
            <Link className="button button--accent button--big" to="/java-ime">{t('Shko te java ime')}</Link>
            <StopSigns />
          </div>
        </div>
      </div>
    </section>
  );
}
