import { expect, it } from 'vitest';
import { goals } from '../account/options';
import { foodAdvice, needsProteinLine } from './nutrition';

const TODAY = '2026-12-26';
const member = { goal: 'weight', birth_year: 1995, height_cm: 170, weight_kg: 75 } as const;
const well = { pregnancy: false, recent_birth: false, heart_condition: false, heart_medicine: false };

it('follows the goal of a healthy member, also without health answers or a profile', () => {
  for (const { value: goal } of goals) for (const health of [well, null]) expect(foodAdvice({ ...member, goal }, health)).toBe(goal);
  expect(foodAdvice(null, null)).toBe('fitness');
});

it('never speaks of losing weight or more protein in pregnancy or with an illness', () => {
  for (const { value: goal } of goals) {
    expect(foodAdvice({ ...member, goal }, { ...well, pregnancy: true, heart_condition: true })).toBe('pregnancy');
    expect(foodAdvice({ ...member, goal }, { ...well, heart_condition: true, recent_birth: true })).toBe('doctor');
    expect(foodAdvice({ ...member, goal }, { ...well, heart_medicine: true })).toBe('doctor');
    expect(foodAdvice({ ...member, goal }, { ...well, recent_birth: true })).toBe('after-birth');
  }
  for (const advice of ['pregnancy', 'doctor'] as const) expect(needsProteinLine(advice, { ...member, birth_year: 1950 }, TODAY)).toBe(false);
});

it('does not help a light member lose weight', () => {
  expect(foodAdvice({ ...member, weight_kg: 57 }, well)).toBe('low-weight');
  expect(foodAdvice({ ...member, weight_kg: 58 }, well)).toBe('weight');
  expect(foodAdvice({ ...member, weight_kg: 50, goal: 'muscle' }, well)).toBe('muscle');
  expect(foodAdvice({ ...member, weight_kg: 50, height_cm: null }, well)).toBe('weight');
});

it('adds the protein line from 65 on, once', () => {
  expect(needsProteinLine('weight', { ...member, birth_year: 1961 }, TODAY)).toBe(true);
  expect(needsProteinLine('weight', { ...member, birth_year: 1962 }, TODAY)).toBe(false);
  expect(needsProteinLine('muscle', { ...member, birth_year: 1950 }, TODAY)).toBe(false);
  expect(needsProteinLine('fitness', { ...member, birth_year: null }, TODAY)).toBe(false);
});
