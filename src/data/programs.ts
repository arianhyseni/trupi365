export interface Program {
  name: string;
  audience: string;
  schedule: string;
  equipment: string;
  /** Load of each week, in percent. */
  weeklyLoad: number[];
}

/** Weeks at or below this load are easy on purpose. */
export const EASY_WEEK_LOAD = 60;

// Draft content. The programs still need the trainer's approval.
export const programs: Program[] = [
  { name: 'Fillestare në shtëpi', audience: 'Për kë nuk është stërvitur kurrë, ose prej kohësh', schedule: '4 javë, 3 ditë, 30 min', equipment: 'Pa pajisje', weeklyLoad: [65, 80, 95, 55] },
  { name: '20 minuta HIIT, pa kërcime', audience: 'Për ditë të ngjeshura dhe apartament', schedule: '4 javë, 4 ditë, 20 min', equipment: 'Dorëza të lehta', weeklyLoad: [70, 85, 100, 60] },
  { name: 'Forcë në palestër', audience: 'Për kë i di lëvizjet bazë', schedule: '8 javë, 3 ditë, 60 min', equipment: 'Shtangë dhe dorëza', weeklyLoad: [70, 80, 90, 55, 80, 90, 100, 55] },
  { name: 'Forcë dhe not', audience: 'Dy ditë palestër, dy ditë pishinë', schedule: '6 javë, 4 ditë, 50 min', equipment: 'Palestër dhe pishinë', weeklyLoad: [70, 82, 92, 55, 90, 100] },
];
