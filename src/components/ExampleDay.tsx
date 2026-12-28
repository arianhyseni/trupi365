import { todayIso } from '../lib/date';
import { buildFitnessProgram } from '../lib/program';
import { programWeek } from '../lib/week';
import { t } from '../i18n';
import { Still } from './Still';

const SHOWN = 4;
const AGE = 30;

/** On the first page: a real workout, made with the same rules as those of members. */
export function ExampleDay({ age }: { age: number | null }) {
  const today = todayIso();
  const years = age ?? AGE;
  const program = buildFitnessProgram({
    member_number: 1, birth_year: Number(today.slice(0, 4)) - years, goal: 'fitness', level: 'beginner', trained_lately: false, program_from: today,
    place: 'gym', equipment: [], days_per_week: 3, minutes: 45, split: null, push_start: null,
  }, null, { today, workouts: [] });
  if (program.status !== 'ready') return null;
  const [{ name, exercises }] = programWeek(program.workouts);
  return (
    <section className="section gutter example-day">
      <div className="container">
        <h2>{t('Shembull i një dite')}</h2>
        <p>{t('{name}, {age} vjeç, fillestar, në palestër', { name, age: years })}</p>
        <ul>
          {exercises.slice(0, SHOWN).map((e) => <li key={e.name}><Still id={e.plan.id} /><b>{e.name}</b><span>{e.dose}</span></li>)}
        </ul>
        {exercises.length > SHOWN && <p>{t('Edhe {count} të tjera, me figurë që lëviz për secilin ushtrim.', { count: exercises.length - SHOWN })}</p>}
      </div>
    </section>
  );
}
