import { useState } from 'react';
import type { Sex } from '../data/muscles';
import { dayOptions, placeOptions, type DaysPerWeek, type Place } from '../data/plans';
import { Choice, sexOptions } from './Choice';
import { WeekView } from './WeekView';

/** Lets a visitor try a week before signing up. */
export function WeekPlanner() {
  const [sex, setSex] = useState<Sex>('f');
  const [place, setPlace] = useState<Place>('home');
  const [days, setDays] = useState<DaysPerWeek>(3);

  return (
    <WeekView sex={sex} place={place} days={days}>
      <h1>Java jote, e vizatuar në trup</h1>
      <p>Zgjidh ku stërvitesh dhe sa ditë ke. Trupi tregon cilët muskuj punojnë, sa punojnë dhe cilët i ke harruar.</p>
      <div className="hero__choices">
        <Choice onDark label="Trupi" options={sexOptions} value={sex} onChange={setSex} />
        <Choice onDark label="Ku stërvitesh" options={placeOptions} value={place} onChange={setPlace} />
        <Choice onDark label="Ditë në javë" options={dayOptions} value={days} onChange={setDays} />
      </div>
    </WeekView>
  );
}
