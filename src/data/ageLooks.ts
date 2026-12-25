/** What the first page shows for an age. Colors and lettering are in styles.css, by `id`. */
export interface AgeLook {
  id: 'young' | 'busy' | 'steady' | 'strong';
  /** The first age of the group. */
  from: number;
  title: string;
  text: string;
  button: string;
  /** Key in figures.ts, and its name while training. */
  exercise: string;
  exerciseName: string;
}

export const MIN_AGE = 18;
export const MAX_AGE = 75;

// Draft texts and exercises, not yet checked by the trainer.
export const ageLooks: AgeLook[] = [
  { id: 'young', from: 18, title: 'Kërce. Tani.', text: 'Një lëvizje, një minutë. Pa llogari dhe pa pajisje.', button: 'Nis 60 sekonda', exercise: 'starJump', exerciseName: 'Kërcim yll' },
  { id: 'busy', from: 25, title: 'Ke një minutë?', text: 'Mes punës dhe gjithçkaje tjetër, fillo me kaq.', button: 'Provo 60 sekonda', exercise: 'lunge', exerciseName: 'Hap prapa' },
  { id: 'steady', from: 35, title: 'Një minutë për shpinën.', text: 'Ngadalë, me frymëmarrje. Figura të tregon ritmin.', button: 'Fillo me qetësi', exercise: 'birdDog', exerciseName: 'Krah e këmbë të kundërta' },
  { id: 'strong', from: 45, title: 'Fort në këmbë.', text: 'Një karrige mjafton. Ulu dhe ngrihu me figurën.', button: 'Provo një minutë', exercise: 'chairSquat', exerciseName: 'Ulje deri te karrigia' },
];

export const lookForAge = (age: number): AgeLook => ageLooks.findLast((look) => age >= look.from) ?? ageLooks[0];
export const clampAge = (age: number): number => Math.max(MIN_AGE, Math.min(MAX_AGE, Math.round(age)));
