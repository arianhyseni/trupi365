import type { Sex } from './muscles';

/** The pictures start at these ages, five for women and five for men in each group. */
export const avatarAges = [
  { value: 18, label: '18–24' },
  { value: 25, label: '25–34' },
  { value: 35, label: '35–44' },
  { value: 45, label: '45+' },
] as const;
export type AvatarAge = (typeof avatarAges)[number]['value'];

const files = import.meta.glob<string>('../assets/avatars/*.webp', { eager: true, query: '?url', import: 'default' });

export const avatarsFor = (sex: Sex, age: AvatarAge): string[] => [1, 2, 3, 4, 5].map((n) => `${sex}-${age}-${n}`);

export const avatarPicture = (avatar: string | null): string | undefined => files[`../assets/avatars/${avatar}.webp`];

/** The group of the saved picture, or else of the member's own age. */
export function avatarAgeOf(avatar: string | null, birthYear: number | null, thisYear = new Date().getFullYear()): AvatarAge {
  const saved = avatarAges.find((a) => a.value === Number(avatar?.split('-')[1]));
  const age = birthYear === null ? 25 : thisYear - birthYear;
  return (saved ?? avatarAges.findLast((a) => a.value <= age) ?? avatarAges[0]).value;
}
