import type { Stage } from './program';
import { t } from '../i18n';

// What the member reads about how hard to work.

const effort = (few: number, many: number) =>
  t('Zgjidh një peshë me të cilën mund të bësh edhe {few} ose {many} përsëritje më shumë, dhe ndalo aty. Kur e arrin numrin më të lartë në çdo seri, dy stërvitje radhazi, faqja të sugjeron peshë më të madhe ose një variant më të vështirë.', { few, many });
const SENIOR_EFFORT = t('Puno me lodhje mesatare, 5 ose 6 nga 10, dhe pusho plotësisht mes serive. Tri ditë në javë ushtro drejtpeshimin: qëndro në një këmbë pranë një karrigeje, 10 deri 30 sekonda për këmbë.');

export const strengthEffort = ({ senior, level }: Pick<Stage, 'senior' | 'level'>) => (senior ? SENIOR_EFFORT : level === 'beginner' ? effort(3, 4) : effort(2, 3));

/** For the first time with a weight, when there is nothing to compare with. The same rule as above, in one line. */
export const firstWeight = ({ senior, level }: Pick<Stage, 'senior' | 'level'>) => (senior
  ? t('Nis me peshë të lehtë, me lodhje 5 ose 6 nga 10.')
  : t('Merr një peshë që të mbeten edhe {few} ose {many} përsëritje në rezervë.', level === 'beginner' ? { few: 3, many: 4 } : { few: 2, many: 3 }));

export const hiitEffort = (level: string) =>
  t('Puno me lodhje {level} nga 10 dhe pusho mirë mes lëvizjeve. Kur teknika prishet, ngadalëso. Lëri së paku 48 orë mes dy orëve HIIT.', { level });

/** Without weights, the last repetitions show how hard it was. */
export const travelEffort = ({ senior, level }: Pick<Stage, 'senior' | 'level'>) => (senior
  ? t('Puno me lodhje mesatare, 5 ose 6 nga 10.')
  : t('Ndalo kur mund të bësh edhe {few} ose {many} përsëritje më shumë.', level === 'beginner' ? { few: 3, many: 4 } : { few: 2, many: 3 }));
