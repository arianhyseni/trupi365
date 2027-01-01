import { useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { agreeToSleepNotes, deleteSleep, useSleep } from '../account/sleep';
import { useAccount } from '../account/useAccount';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { ConfirmBox } from '../components/ConfirmBox';
import { Checkbox, FormError, FormPage } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { Icon } from '../components/Icon';
import { More } from '../components/More';
import { Rich } from '../components/Rich';
import { SleepDial } from '../components/SleepDial';
import { NapSheet, NightSheet } from '../components/SleepSheets';
import { shortWeekdays, weekdays } from '../data/plans';
import { formatDate, todayIso, weekdayOf } from '../lib/date';
import { averageNight, clockOf, lengthText, minutesOf, nightTimes, nowLocal, sleepAdvice, sleepRange, sleepWeek, trainsOn, wokeOn, type AdviceId, type SleepDay, type SleepNote } from '../lib/sleep';
import { useRoom } from '../lib/useRoom';
import { useSportColor } from '../lib/useSportColor';
import { toast } from '../lib/toast';
import { t } from '../i18n';

const advice: Record<AdviceId, [title: string, text: string]> = {
  start: [t('Shëno natën e parë'), t('Pas pak netësh shfaqet këtu një këshillë për ty.')],
  birth: [t('Pusho kur fle bebja'), t('Tani nuk e zgjedh vetë kur fle. Kërko ndihmë nga të tjerët, që të kesh kohë për pushim.')],
  slow: [t('Mos fli gjatë ditës tani për tani'), t('Disa netë të mori shumë kohë të flije. Zgjohu çdo ditë në të njëjtën orë. Nëse vazhdon 3 muaj, fol me mjekun.')],
  light: [t('Sot stërvitu më lehtë'), t('Mbrëmë fjete 6 orë ose më pak. Zgjidh pesha më të lehta dhe mos provo rekorde.')],
  nap: [t('Sot të ndihmon një gjumë i shkurtër'), t('Mbrëmë fjete më pak se 7 orë. Fli rreth 20 minuta mes orës 13:00 dhe 16:00. Prit të paktën një orë para stërvitjes.')],
  early: [t('Sonte shko më herët në shtrat'), t('Mbrëmë fjete më pak se 7 orë. Për sot mjafton me gjumë dite, sepse gjumi i vonshëm ta prish natën.')],
  earlier: [t('Këtë javë shko 30 minuta më herët në shtrat'), t('Mesatarisht fle më pak se 7 orë. Gjumi e ndihmon trupin të marrë veten pas stërvitjes.')],
  regular: [t('Zgjohu çdo ditë rreth së njëjtës orë'), t('Orët e zgjimit ndryshojnë shumë gjatë javës. Pas netëve të shkurtra, 1 deri 2 orë më shumë në ditët e lira janë në rregull.')],
  tired: [t('Fle mjaft, por shpesh zgjohesh keq'), t('Nëse vazhdon kështu, fol me mjekun.')],
  more: [t('Vazhdo t\'i shënosh netët'), t('Me 4 netë ose më shumë, këshilla bëhet më e saktë.')],
  good: [t('Gjumi yt duket mirë'), t('Vazhdo kështu.')],
};

/** What is open over the page: a night by the day of waking up, a new nap, or a nap that is changed. */
type Open = { night: string } | { nap: SleepNote | null };

export function SleepPage() {
  const { account, error: accountError } = useAccount({ remembered: true });
  const { sleep, error, reload } = useSleep();
  useSportColor(account?.profile?.sport);
  useRoom('sleep');
  if (error ?? accountError) return <LoadProblem title={t('Gjumi')} message={error ?? accountError} />;
  if (!sleep || !account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!sleep.agreed) return <Consent reload={reload} />;

  const { profile, health, own } = account;
  const today = todayIso();
  const situation = { now: nowLocal(), trainsToday: profile !== null && trainsOn(today, profile, health, own), afterBirth: health?.recent_birth === true };
  return <Nights notes={sleep.notes} range={sleepRange(profile?.birth_year ?? null, today)} {...{ today, situation, reload }} />;
}

function Consent({ reload }: { reload: () => Promise<void> }) {
  const userId = useUserId();
  const { busy, error, submit } = useSubmit(async () => {
    await agreeToSleepNotes(userId);
    await reload();
  });
  return (
    <FormPage title={t('Gjumi')}>
      <p>{t('Shëno sa fle dhe merr këshilla të thjeshta për gjumin e natës dhe të ditës.')}</p>
      <form className="form" onSubmit={(event: FormEvent) => submit(event)}>
        <ul className="dots">
          <li>{t('Ruajmë kur të zuri gjumi, kur u zgjove, si u ndjeve dhe gjumin e ditës.')}</li>
          <li>{t('Anëtarët e tjerë nuk i shohin dhe nuk shfaqen në panelin e administratorëve.')}</li>
          <li>{t('I fshin të gjitha kur të duash te kjo faqe.')}</li>
        </ul>
        <Checkbox required><Rich text="Pajtohem që Trupi365 t'i ruajë shënimet e mia për gjumin. <a>Si ruhen të dhënat</a>" tags={{ a: <Link to="/privatesia" target="_blank" /> }} /></Checkbox>
        <button className="button button--accent button--big" disabled={busy}>{busy ? t('Po ruhet…') : t('Fillo')}</button>
        <FormError message={error} />
      </form>
    </FormPage>
  );
}

interface NightsProps {
  notes: SleepNote[];
  today: string;
  range: readonly [number, number];
  situation: Parameters<typeof sleepAdvice>[1];
  reload: () => Promise<void>;
}

function Nights({ notes, today, range, situation, reload }: NightsProps) {
  const week = sleepWeek(notes, today);
  const { night } = week[week.length - 1];
  const { state } = useLocation() as { state: { note?: boolean } | null };
  // "Shëno" on "Java ime" leads straight to the question.
  const [open, setOpen] = useState<Open | null>(() => (state?.note && !night ? { night: today } : null));
  const close = () => setOpen(null);
  const [title, text] = advice[sleepAdvice(week, situation)];
  /** The times of a noted night, or of the one noted most recently, which are a good first guess. */
  const timesOf = (note: SleepNote | undefined = notes.find((n) => n.kind === 'night')) => (note ? [clockOf(note.started_at), clockOf(note.ended_at)] as const : ['23:00', '07:00'] as const);
  /** What the member set on the dial, until it is saved. */
  const [turned, setTurned] = useState<readonly [string, string] | null>(null);
  const times = turned ?? timesOf(night ?? undefined);
  const nightOf = (day: string) => notes.find((n) => n.kind === 'night' && wokeOn(n) === day) ?? null;
  const mean = averageNight(week);
  /** How long the night or nap was that was just saved, said above the advice. */
  const [savedNow, setSavedNow] = useState<string | null>(null);
  const help = useRef<HTMLDivElement>(null);
  const saved = async (note: SleepNote | null) => {
    await reload();
    if (open && 'night' in open) setTurned(null);
    setSavedNow(note && lengthText(minutesOf(note)));
    // On a phone the advice may be under the menu, and it is why someone notes the night.
    if (note) requestAnimationFrame(() => help.current?.scrollIntoView({ block: 'nearest' }));
  };
  return (
    <section className="sleep">
      <title>{t('Gjumi, Trupi365')}</title>
      <div className="poster sleep__poster">
        <SleepDial asleep={times[0]} awake={times[1]} onChange={(...next) => setTurned(next)} />
        <div className="sleep__say">
          <h1>{t('Gjumi')}</h1>
          {mean !== null && <p className="poster__hero" data-wide={mean % 60 !== 0}>{mean % 60 ? short(mean) : mean / 60}<small>{t('orë')}</small></p>}
          <p>{mean === null ? t('Shëno natën e parë') : t('mesatarisht në 7 netët e fundit')}</p>
        </div>
        <Hanging week={week} range={range} onPick={(day) => setOpen({ night: day })} />
        <div className="sleep__do">
          <button type="button" className={`button ${night && !turned ? 'button--quiet' : 'button--accent'}`} onClick={() => setOpen({ night: today })}>{night && !turned ? t('Ndrysho natën') : t('Shëno natën, {length}', { length: hours(minutesOf(nightTimes(today, ...times))) })}</button>
          <button type="button" className="button button--quiet" onClick={() => setOpen({ nap: null })}><Icon name="plus" />{t('Gjumë dite')}</button>
        </div>
      </div>
      <div className="sleep__help">
        <div className="sleep__advice" role="status" ref={help}><Icon name="moon" /><div>{savedNow && <p className="sleep__saved"><Icon name="check" />{t('U ruajt: {length}', { length: savedNow })}</p>}<h2>{title}</h2><p>{text}</p><small>{t('E mira për shumicën, {from}–{to} orë', { from: range[0], to: range[1] })}</small></div></div>
        <h2>{t('Çfarë e ndihmon gjumin')}</h2>
        <ul className="sleep__tips">
          <li><Icon name="sun" />{t('Dritë dite në mëngjes.')}</li>
          <li><Icon name="windowOpen" />{t('Dhomë e freskët, e errët dhe e qetë.')}</li>
          <li><Icon name="book" />{t('Një rutinë e qetë para gjumit.')}</li>
          <li><Icon name="cup" />{t('Pa kafe, alkool ose ushqim të rëndë afër orës së gjumit.')}</li>
        </ul>
        <div className="folds folds--cards">
            <More title={t('Kur të flasësh me mjekun')}>
              <ul className="dots">
                <li>{t('Gërhet fort, të ndalet frymëmarrja ose zgjohesh duke u mbytur.')}</li>
                <li>{t('Je i lodhur ose e lodhur çdo ditë, edhe pse fle mjaft.')}</li>
                <li>{t('Fle keq 3 ose më shumë netë në javë, prej 3 muajsh.')}</li>
              </ul>
            </More>
            <More title={t('Shënimet e mia dhe privatësia')}>
              <Notes notes={notes} onOpen={(note) => setOpen(note.kind === 'nap' ? { nap: note } : { night: wokeOn(note) })} />
              <DeleteAll reload={reload} />
            </More>
        </div>
      </div>
      {open && ('night' in open
        ? <NightSheet day={open.night} saved={nightOf(open.night)} first={open.night === today ? times : timesOf(nightOf(open.night) ?? undefined)} onSaved={saved} onClose={close} />
        : <NapSheet saved={open.nap} onSaved={saved} onClose={close} />)}
    </section>
  );
}

/** Minutes as 7:30. */
const short = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

/** Minutes as "7:30 orë", which fits on a button. */
const hours = (minutes: number) => (minutes % 60 ? `${short(minutes)} ${t('orë')}` : lengthText(minutes));

/** The last seven nights hang from above, longer for more sleep. The band behind them is where sleep is good for most people. */
const Hanging = ({ week, range, onPick }: { week: SleepDay[]; range: readonly [number, number]; onPick: (day: string) => void }) => (
  <div className="sleep__nights" role="group" aria-label={t('7 netët e fundit')} style={{ '--from': range[0], '--to': range[1] } as CSSProperties}>
    <p className="sleep__band" aria-hidden="true"><span>{t('{from}–{to} orë', { from: range[0], to: range[1] })}</span></p>
    {week.map(({ date, night, slept, napped }) => {
      const day = `${weekdays[weekdayOf(date)]}, ${formatDate(date)}`;
      const length = lengthText(slept);
      return (
        <button
          key={date} type="button" onClick={() => onPick(date)}
          aria-label={!night ? t('{day}: e pashënuar. Shëno natën', { day }) : napped ? t('{day}: {length}, gjumë dite {nap}. Ndrysho natën', { day, length, nap: lengthText(napped) }) : t('{day}: {length}. Ndrysho natën', { day, length })}
        >
          <i className={night ? undefined : 'is-empty'} style={{ '--hours': Math.min(10, slept / 60) } as CSSProperties} />
          <b>{shortWeekdays[weekdayOf(date)]}</b>
          <small>{night ? short(slept) : <Icon name="plus" />}</small>
          {napped > 0 && <small>+{short(napped)}</small>}
        </button>
      );
    })}
  </div>
);

/** Notes shown at a time. */
const PIECE = 7;

function Notes({ notes, onOpen }: { notes: SleepNote[]; onOpen: (note: SleepNote) => void }) {
  const [shown, setShown] = useState(PIECE);
  if (!notes.length) return <p className="muted">{t('Ende pa shënime.')}</p>;
  return (
    <>
      <ul className="day-list">
        {notes.slice(0, shown).map((note) => {
          const name = note.kind === 'nap' ? t('Gjumë dite') : t('Nata');
          const date = formatDate(wokeOn(note));
          return (
            <li key={note.id}>
              <span>{name}, {lengthText(minutesOf(note))}<small>{date}, {clockOf(note.started_at)}–{clockOf(note.ended_at)}</small></span>
              <button type="button" className="button button--quiet" aria-label={t('Ndrysho: {name}, {date}', { name, date })} onClick={() => onOpen(note)}>{t('Ndrysho')}</button>
            </li>
          );
        })}
      </ul>
      {notes.length > shown && <button type="button" className="button button--quiet" onClick={() => setShown(shown + 4 * PIECE)}>{t('Shfaq më shumë')}</button>}
    </>
  );
}

function DeleteAll({ reload }: Pick<NightsProps, 'reload'>) {
  const userId = useUserId();
  const [asking, setAsking] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    await deleteSleep(userId);
    await reload();
    toast({ look: 'saved', title: t('Të gjitha shënimet u fshinë') });
  });
  return (
    <div className="sleep__delete">
      <p className="muted"><Rich text="Këto shënime i përdorim vetëm për këtë faqe dhe këshillën tënde. <a>Si ruhen të dhënat</a>" tags={{ a: <Link to="/privatesia" /> }} /></p>
      {asking ? (
        <ConfirmBox label={t('Fshiji të gjitha shënimet')} no={t('Jo, mbaji')} yes={busy ? t('Po fshihen…') : t('Po, fshiji')} danger busy={busy} onNo={() => setAsking(false)} onYes={() => submit()}>
          <Rich text="<b>T'i fshijmë të gjitha shënimet për gjumin dhe ta tërheqim pajtimin tënd?</b> Kjo nuk kthehet mbrapa." />
        </ConfirmBox>
      ) : <button type="button" className="button button--quiet" onClick={() => setAsking(true)}>{t('Fshiji të gjitha shënimet')}</button>}
      <FormError message={error} />
    </div>
  );
}

