import { expect, it } from 'vitest';
import type { Profile, SavedHealth, SoreArea } from '../account/options';
import { copyOfWeek } from './siteWeek';
import { daysProblem, withAllowedDays } from './trainingDays';
import { memberWorkouts, plannedDays } from './week';

const member: Profile = {
  member_number: 7, first_name: 'Arta', avatar: null, sex: 'f', birth_year: 1995, height_cm: null, weight_kg: null, sport: 'other', goal: 'muscle', target_date: null, target_weight_kg: null, level: 'middle',
  trained_lately: true, program_from: '2026-12-01', place: 'gym', equipment: [], days_per_week: 3, training_days: null, split: null, minutes: 45, jumps: false, program_edits: [], push_start: null,
};
const health = (change: Partial<SavedHealth> = {}): SavedHealth => ({
  heart_condition: false, chest_pain: false, dizziness: false, joint_problem: false, heart_medicine: false, pregnancy: false, recent_birth: false, other_reason: false,
  questions_version: 2, sore_areas: [], needs_doctor: false, doctor_agreed: false, doctor_agreed_on: null, ...change,
});

it('gives a member of another sport the Fitnes program', () => {
  const training = { today: '2026-12-26', workouts: [] };
  for (const goal of ['weight', 'muscle', 'strength'] as const) for (const place of ['home', 'gym'] as const) for (const birth_year of [1995, 1955]) for (const sore_areas of [[], ['knees']] as SoreArea[][]) {
    const other = { ...member, goal, place, birth_year };
    const fitness: Profile = { ...other, sport: 'fitness' };
    const answers = health({ sore_areas });
    expect(memberWorkouts(other, answers, [])).toEqual(memberWorkouts(fitness, answers, []));
    expect(memberWorkouts(other, answers, []).length).toBeGreaterThan(0);
    expect(plannedDays(other, answers, [])).toBe(plannedDays(fitness, answers, []));
    expect(copyOfWeek(other, answers, training)).toEqual(copyOfWeek(fitness, answers, training));
  }
  expect(memberWorkouts(member, health({ needs_doctor: true }), [])).toEqual([]);
});

it('allows as many days as Fitnes', () => {
  expect(daysProblem('other', [0, 1, 2, 3, 4, 5])).toBeNull();
  expect(withAllowedDays({ ...member, days_per_week: 6 }).days_per_week).toBe(6);
});
