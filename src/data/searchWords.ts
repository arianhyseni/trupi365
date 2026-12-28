import type { Muscle } from './muscles';

/**
 * Other words that people type for the same thing, in both languages. They are only searched, never shown,
 * so words that the site itself doesn't use are welcome here. They are written without ë and ç, as the search drops them.
 */
export const muscleWords: Record<Muscle, string> = {
  gluteal: 'vithe prapanice glutes gluteal butt booty',
  quadriceps: 'kofshe kembe kuadriceps quads quadriceps thighs legs',
  hamstring: 'kofshe kembe hamstrings thighs legs',
  calves: 'pulpa kembe calf calves legs',
  chest: 'gjoks kraharor chest pecs pectorals',
  'upper-back': 'shpine kurriz upper back lats latissimus',
  'lower-back': 'shpine kurriz mesi lower back',
  deltoids: 'supe shpatulla shoulders delts deltoids',
  biceps: 'biceps krahe arms',
  triceps: 'triceps krahe arms',
  abs: 'bark stomak abs abdominals core belly stomach',
  obliques: 'bark anash stomak obliques abs core',
  adductors: 'kofshe brendshme kembe adductors inner thighs legs',
  trapezius: 'trapez shpine trapezius traps back',
  forearm: 'parakrah krahe forearms arms',
  neck: 'qafe neck',
  tibialis: 'kerci kembe tibialis shin legs',
};

/** What people type when they have no equipment. It is searched as "bodyweight", so "pajisje" alone finds only the machines. */
export const noEquipment = /\b(?:pa pajisje|(?:no|without) equipment)\b/g;
export const noEquipmentWords = 'bodyweight body weight trupit shtepi home';

/** When a name or the equipment has the first, the exercise is found by the second too. All without marks. */
export const sameThings: [RegExp, string][] = [
  [/\b(?:shtang|barbell)/, 'shtange barbell'],
  [/\b(?:peshe? dore|pesha dore|dumbbell)/, 'pesha dore doreza gira dumbbells db'],
  [/\bkettlebell/, 'kettlebell gira kb'],
  [/\b(?:kabllo|cable)/, 'kabllo cable'],
  [/\b(?:pajisj|machine)/, 'pajisje aparat makine makineri machine'],
  [/\b(?:shirit(?! vrapimi)|band\b)/, 'shirit llastik gome resistance band'],
  [/\b(?:shufer|pull-up bar)/, 'shufer bar'],
  [/\b(?:stol|bench)/, 'stol bench'],
  [/\b(?:push-up|pompa)/, 'pompa sklek pushup'],
  [/\b(?:romanian deadlift)/, 'rdl'],
  [/\boverhead press/, 'ohp military press'],
  [/\btreadmill/, 'piste vrapim running'],
  [/\b(?:treadmill|bike|rowing machine|stair climber|jump rope|battle ropes|burpee|jumping jack|star jump|high knees|butt kicks|mountain climber)/, 'kardio cardio'],
];

/** Small words that say nothing about the exercise. */
export const emptyWords = new Set('me ne te nga dhe ose per i e se with on in the and or for of a an to ushtrim ushtrime ushtrimet exercise exercises'.split(' '));
