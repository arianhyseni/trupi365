import { EASY_WEEK_LOAD, programs } from '../data/programs';

export function ProgramList() {
  return (
    <section id="programet" className="section section--grey gutter">
      <div className="container">
        <h2 className="title">Programe me fillim dhe fund</h2>
        <p className="lead">Shtyllat tregojnë ngarkesën e çdo jave. Java e errët është e lehtë me qëllim, që trupi të rikuperohet.</p>
        <ul className="programs">
          {programs.map((p) => (
            <li key={p.name}>
              <div className="programs__name"><h3>{p.name}</h3><p>{p.audience}</p></div>
              <div className="programs__time"><b>{p.schedule}</b><p>{p.equipment}</p></div>
              <div className="programs__load" role="img" aria-label={`Ngarkesa sipas javëve: ${p.weeklyLoad.join(', ')} për qind`}>
                {p.weeklyLoad.map((load, week) => (
                  <span key={week} className={load <= EASY_WEEK_LOAD ? 'is-easy' : undefined} style={{ height: `${load}%` }} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
