import { useState } from 'react';
import { Link } from 'react-router';
import test from '../assets/objects/test.webp';
import type { Account } from '../account/data';
import type { Profile } from '../account/options';
import { todayIso } from '../lib/date';
import { stageOf } from '../lib/program';
import { isTestDue, testChoice } from '../lib/startTest';
import type { SavedWorkout } from '../lib/training';
import { t } from '../i18n';

const KEY = 'trupi365:testi-jo-tani';
const readLater = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};

/** Offers the test on "Java ime". Nobody has to do it, and "Jo tani" hides it for four weeks. */
export function TestOffer({ profile, health, lastTest, workouts }: Pick<Account, 'health' | 'lastTest'> & { profile: Profile; workouts: SavedWorkout[] }) {
  const today = todayIso();
  const [later, setLater] = useState(readLater);
  if (!isTestDue(lastTest, today) || !isTestDue(later, today)) return null;
  if (testChoice(profile, health, stageOf(profile, health, { today, workouts }).easy, today).status !== 'ready') return null;
  const hide = () => {
    setLater(today);
    try { localStorage.setItem(KEY, today); } catch { /* It then comes back with the next visit. */ }
  };
  return (
    <div className="pic test-offer" data-colors="test">
      <img src={test} alt="" loading="lazy" />
      <h2>{t('Testo nivelin tënd')}</h2>
      <p>{lastTest ? t('Kaluan 4 javë. Shiko sa je forcuar.') : t('Deri në 12 minuta në shtëpi, nëse do. Programi yt bëhet më i saktë.')}</p>
      <div className="form__buttons">
        <Link className="button button--white button--small" to="/testi">{t('Shiko testin')}</Link>
        <button type="button" className="button button--quiet button--small" onClick={hide}>{t('Jo tani')}</button>
      </div>
    </div>
  );
}
