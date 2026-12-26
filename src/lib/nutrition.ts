import type { Goal, Profile, SavedHealth } from '../account/options';
import { SENIOR_AGE } from '../data/fitnessProgram';
import { partsOf } from './date';

/** Below this body mass index there is no advice for losing weight. From the plan the trainer approved on 26/12/2026. */
export const LOW_BMI = 20;

export type FoodAdvice = Goal | 'pregnancy' | 'doctor' | 'low-weight' | 'after-birth';

type Member = Pick<Profile, 'goal' | 'birth_year' | 'height_cm' | 'weight_kg'>;
type Health = Pick<SavedHealth, 'pregnancy' | 'recent_birth' | 'heart_condition' | 'heart_medicine'>;

/** The one piece of advice for a member. The first case that fits comes before the goal. */
export function foodAdvice(member: Member | null, health: Health | null): FoodAdvice {
  if (health?.pregnancy) return 'pregnancy';
  if (health?.heart_condition || health?.heart_medicine) return 'doctor';
  if (member?.goal === 'weight' && isLight(member)) return 'low-weight';
  if (health?.recent_birth) return 'after-birth';
  return member?.goal ?? 'fitness';
}

export const isLight = ({ height_cm, weight_kg }: Pick<Profile, 'height_cm' | 'weight_kg'>) => height_cm !== null && weight_kg !== null && weight_kg / (height_cm / 100) ** 2 < LOW_BMI;

/** From 65 on, a line about protein goes with advice that does not speak of it. More protein is not for everyone who needs a doctor. */
export const needsProteinLine = (advice: FoodAdvice, member: Member | null, today: string): boolean =>
  !['pregnancy', 'doctor', 'muscle', 'strength'].includes(advice) && member?.birth_year != null && partsOf(today).year - member.birth_year >= SENIOR_AGE;
