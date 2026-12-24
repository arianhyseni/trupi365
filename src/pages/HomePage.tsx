import { ExerciseLibrary } from '../components/ExerciseLibrary';
import { OneRepMax } from '../components/OneRepMax';
import { ProgramList } from '../components/ProgramList';
import { WeekPlanner } from '../components/WeekPlanner';

const articles = [
  { title: 'Sa seri në javë i duhen një muskuli?', text: 'Si ta lexosh hartën e trupit dhe kur të shtosh punë.' },
  { title: 'Not dhe këmbë në të njëjtën javë', text: 'Radha e ditëve që të mos hysh në pishinë me këmbë të lodhura.' },
  { title: 'HIIT pa kërcime: a funksionon?', text: 'Si ta rritësh pulsin pa zhurmë dhe pa i rënduar gjunjët.' },
];

export function HomePage() {
  return (
    <>
      <title>Trupi365, stërvitje në shqip</title>
      <WeekPlanner />
      <ExerciseLibrary />
      <ProgramList />

      <section id="mjetet" className="section gutter">
        <div className="container tools">
          <OneRepMax />
          <div className="trainer">
            <div className="photo-slot trainer__photo">Foto e trajnerit</div>
            <div className="trainer__text">
              <h2>Një trajner, jo një makinë</h2>
              <p>Çdo ushtrim dhe çdo program kontrollohet nga një specialist i forcës dhe kondicionit, që stërvitet edhe në palestër edhe në pishinë.</p>
              {/* TODO: the trainer's name, certificates and photo. */}
              <p><b>[Emri yt]</b><br />[Certifikimet dhe vitet e përvojës]</p>
            </div>
          </div>
        </div>
      </section>

      <section id="artikujt" className="section section--joined gutter">
        <div className="container articles">
          <h2 className="title">Lexo para se të ngresh</h2>
          <ul>
            {articles.map((a) => (
              <li key={a.title}><h3>{a.title}</h3><p>{a.text}</p><small>Së shpejti</small></li>
            ))}
          </ul>
        </div>
      </section>

      <section id="anetaresia" className="join gutter">
        <div className="join__row">
          <div>
            <h2>Falas për anëtarët themelues</h2>
            <p>Regjistrohu, ruaje javën tënde dhe mbaje zbritjen kur të fillojnë pakot me pagesë.</p>
          </div>
          {/* TODO: becomes the sign-up link when accounts are built. */}
          <b className="join__soon">Regjistrimi hapet së shpejti</b>
        </div>
      </section>
    </>
  );
}
