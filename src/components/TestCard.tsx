import { useState } from 'react';
import clipboard from '../assets/objects/test.webp';
import { Link } from 'react-router';
import { deleteTest, saveTest } from '../account/tests';
import { useSubmit } from '../account/useSubmit';
import { updateProfile } from '../account/data';
import { useUserId } from '../account/useUserId';
import { formatDate } from '../lib/date';
import { pushStartOf, type TestResult } from '../lib/startTest';
import { formatNumber } from '../lib/text';
import { pushFigures, testTexts } from '../data/testSteps';
import { offerUndo } from '../account/undo';
import { t } from '../i18n';
import { ConfirmBox } from './ConfirmBox';
import { exerciseName } from './ExerciseName';
import { FormError } from './FormParts';
import { More } from './More';

interface Row { name: string; value: number; unit: string; before: number | null }

/** The newest result of each test, with the one before it. Push-ups are only compared with the same kind. */
function newestResults(tests: TestResult[]): Row[] {
  const rows: Row[] = [];
  const add = (name: string, unit: string, values: (number | null)[]) => {
    const [value, before = null] = values.filter((v) => v !== null);
    if (value !== undefined) rows.push({ name, value, unit, before });
  };
  const kind = tests.find((test) => test.push_kind)?.push_kind;
  if (kind) add(exerciseName(pushFigures[kind], testTexts.push.title), '', tests.map((test) => (test.push_kind === kind ? test.push_count : null)));
  add(testTexts.chair.title, '', tests.map((test) => test.chair_count));
  add(testTexts.plank.title, ' s', tests.map((test) => test.plank_seconds));
  add(testTexts.waist.title, ' cm', tests.map((test) => test.waist_cm));
  add(t('Pulsi pas shkallës'), '', tests.map((test) => test.pulse));
  return rows;
}

/** The results of the optional test on "Progresi". Tests come newest first. */
export function TestCard({ tests, reload }: { tests: TestResult[]; reload: () => Promise<void> }) {
  const userId = useUserId();
  const [asking, setAsking] = useState<string | null>(null);
  const remove = useSubmit(async () => {
    const gone = tests.find((test) => test.taken_on === asking)!;
    const newest = tests.find((test) => test.push_kind !== null);
    await deleteTest(userId, gone.taken_on, tests);
    await reload();
    setAsking(null);
    offerUndo(t('Testi u fshi'), formatDate(gone.taken_on), async () => {
      await saveTest(gone);
      // The program starts with the push-up of the newest test again.
      if (newest) await updateProfile(userId, { push_start: pushStartOf(newest) });
    });
  });
  return (
    <div className="progress__part progress__part--test" data-colors="test">
      <img src={clipboard} alt="" loading="lazy" />
      <div className="panel-title"><h2>{t('Testi')}</h2>{tests.length > 0 && <span>{formatDate(tests[0].taken_on)}</span>}</div>
      {tests.length === 0 ? <p>{t('Nëse do, testo nivelin tënd në shtëpi. Këtu shihet pastaj sa je forcuar.')}</p> : (
        <ul className="day-list">
          {newestResults(tests).map(({ name, value, unit, before }) => (
            <li key={name}><span>{name}{before !== null && <small>{t('Herën e kaluar {value}', { value: formatNumber(before) + unit })}</small>}</span><b>{formatNumber(value)}{unit}</b></li>
          ))}
        </ul>
      )}
      <Link className="button button--white" to="/testi">{tests.length ? t('Bëje përsëri testin') : t('Shiko testin')}</Link>
      {tests.length > 0 && (
        <div className="folds">
          <More title={t('Testet e bëra')}>
            {asking && (
              <ConfirmBox label={t('Fshije testin')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setAsking(null)} onYes={() => remove.submit()}>
                {t('Ta fshijmë testin e datës {date}? Pastaj ke pak sekonda për ta kthyer.', { date: formatDate(asking) })}
              </ConfirmBox>
            )}
            <FormError message={remove.error} />
            <ul className="day-list">
              {tests.map(({ taken_on }) => (
                <li key={taken_on}><span>{formatDate(taken_on)}</span><button type="button" className="button button--quiet" aria-label={t('Fshije testin e datës {date}', { date: formatDate(taken_on) })} onClick={() => setAsking(taken_on)}>{t('Fshije')}</button></li>
              ))}
            </ul>
          </More>
        </div>
      )}
    </div>
  );
}
