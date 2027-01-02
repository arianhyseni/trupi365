import { labelOf, soreAreas, type Level, type Profile, type SavedHealth } from '../account/options';
import { FASTER_WALK, SWIM_PLAN } from '../data/activities';
import { LOW_IMPACT_BMI } from '../data/fitnessProgram';
import { t } from '../i18n';
import { HIIT } from './aerobics';
import { addDays } from './date';
import { stageOf } from './program';
import type { Training } from './progress';
import { bmiOf, mayGoHard, mayRun } from './restDay';
import { lastWasTooLong, runLoad, tooMuch } from './runLoad';

// Every activity is open to every member. What speaks against it is said before the start, and the member decides.

export type Demanding = 'run' | 'walk' | 'hiit' | 'timer' | 'swim';
export type CautionId = 'answers' | 'age' | 'weight' | 'birth' | 'doctor' | 'sore' | 'easy' | 'rest' | 'back' | 'walked' | 'swam' | 'hiit' | 'sport' | 'today' | 'row' | 'week' | 'long';
export interface Caution { id: CautionId; text: string }

/** Pregnancy, or a health answer that a doctor has to see first. Then no activity starts, like everywhere on the site. */
export const mustAsk = (health: SavedHealth | null): 'pregnancy' | 'doctor' | null =>
  (health?.pregnancy ? 'pregnancy' : health?.needs_doctor && !health.doctor_agreed ? 'doctor' : null);

/** The level that the limits for running go by: in the gentle weeks, from 65 and with a doctor's yes, that of beginners. */
export function runLevel(profile: Profile, health: SavedHealth | null, training: Training): Level {
  const { level, careful } = stageOf(profile, health, training);
  return careful ? 'beginner' : level;
}

/** Why the body needs rest from running on this day, in words. */
export function runCaution(training: Training, level: Level, date = training.today): Caution | null {
  const load = runLoad(training.workouts, date);
  const id = tooMuch(load, level);
  if (!id) return null;
  if (id === 'today') return { id, text: t('Këtë ditë ke vrapuar tashmë.') };
  if (id === 'row') return { id, text: load.row === 1 ? t('Ke vrapuar edhe një ditë më parë. Trupi ka nevojë për një ditë pushim.') : t('Ke vrapuar {days} ditë radhazi. Trupi ka nevojë për një ditë pushim.', { days: load.row }) };
  return { id, text: t('Ke vrapuar {runs} ditë brenda një jave. Për nivelin tënd mjafton.', { runs: load.week }) };
}

const didWithin = ({ today, workouts }: Training, id: string, days: number) => workouts.some((w) => w.performed_on >= addDays(today, -days) && w.performed_on <= today && w.exercises.some((e) => e.id === id));

/** What the member should know before this activity today, the most important first. */
export function cautionsFor(activity: Demanding, profile: Profile, health: SavedHealth | null, training: Training): Caution[] {
  const stage = stageOf(profile, health, training);
  const all: Caution[] = [];
  const add = (when: boolean | null | undefined, id: CautionId, text: () => string) => { if (when) all.push({ id, text: text() }); };

  const run = activity === 'run' ? runCaution(training, runLevel(profile, health, training)) : null;
  if (run) all.push(run);
  add(activity === 'run' && lastWasTooLong(training), 'long', () => t('Vrapimi yt i fundit ishte shumë më i gjatë se ata para tij. Këtë mbaje më të shkurtër.'));
  add(activity === 'walk' && didWithin(training, FASTER_WALK, 1), 'walked', () => t('Ecjen e fundit e bëre me minuta të shpejta. Këtë herë mbaje ritmin të njëjtë.'));
  add(activity === 'swim' && didWithin(training, SWIM_PLAN, 1), 'swam', () => t('Ke notuar dje ose sot. Lëre një ditë mes dy seancave.'));
  add(activity === 'hiit' && didWithin(training, HIIT, 1), 'hiit', () => t('Ke bërë HIIT dje ose sot. Mes dy orëve duhen së paku 48 orë.'));
  add(activity === 'hiit' && !mayGoHard(profile), 'sport', () => t('Programi yt ka tashmë stërvitje të forta. Një orë HIIT më shumë mund të jetë tepër.'));
  add(stage.returning !== null, 'back', () => t('Po kthehesh pas një pushimi. Nis më lehtë se zakonisht.'));
  add(stage.tired || stage.easierWeek, 'rest', () => t('Je në një javë më të lehtë, ose dy stërvitjet e fundit ishin të rënda. Trupi ka nevojë për pushim.'));
  add(health?.recent_birth, 'birth', () => t('Ke lindur gjatë vitit të fundit. Pyet mjekun a je gati për këtë aktivitet.'));
  add(health?.needs_doctor && !health.recent_birth, 'doctor', () => t('Mjeku është pajtuar që të stërvitesh. Pyete edhe për këtë aktivitet.'));
  const sore = activity === 'swim' ? health?.sore_areas.some((area) => ['neck', 'shoulders', 'back'].includes(area)) : (activity === 'run' || activity === 'walk') && health && !mayRun(health);
  add(sore, 'sore', () => t('Ke shënuar dhimbje: {areas}. Ky aktivitet mund ta shtojë.', { areas: health!.sore_areas.map((area) => labelOf(soreAreas, area).toLowerCase()).join(', ') }));
  add(stage.senior, 'age', () => t('Nga mosha 65 vjeç, nis më ngadalë dhe pusho më gjatë.'));
  add(activity !== 'swim' && bmiOf(profile) >= LOW_IMPACT_BMI, 'weight', () => t('Me peshën që ke shënuar, nyjat ngarkohen më shumë. Nis shkurt dhe ngadalë.'));
  add(stage.easy || stage.gentle, 'easy', () => t('Je në javët e para, dhe trupi po mësohet ende me stërvitjen.'));
  add(!health || profile.birth_year === null, 'answers', () => t('Na mungojnë disa përgjigje për shëndetin ose moshën, prandaj nuk dimë çfarë të kesh parasysh.'));
  return all;
}
