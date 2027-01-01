# Members' own programs

### Members' own programs

`/programi-im` lists the member's programs by folder. At most one is in use (a unique index sees to it), and `use_own_program` switches. A program is one row of `own_programs`:

- `days`: the workouts. An exercise can have a `rule` for how it gets harder (`src/lib/ownRules.ts`): a fixed increase, a percentage of the maximum, a few more repetitions, or nothing. Without a rule, the site suggests the weight as in its own programs.
- `plan`: phases of some weeks each (`src/lib/ownPlan.ts`), counted by Mondays from `started_on`, and `turns` for workouts that take turns, as in 5×5 (`src/lib/ownTemplates.ts`).

`ownWeek` works out the week of today from both, and puts the weight of a rule in `advice` of the exercise, which the workout page then shows in place of its usual suggestion. Members who start gently, from 65 or with a doctor's yes never get heavy phases or more sets.

`lift_maxes` has the maxima the member typed. Without one, the best set of the last 12 weeks gives an estimate. `/forca` has the total of the three lifts, the competition (`competitions`) with its attempts, and the plan until then (`src/lib/powerlifting.ts`).

`own_exercises` has the exercises a member added. Their ids begin with `mine-`, and `src/data/memberExercises.ts` holds them once loaded, so names, muscles and weights are found like those of the library. Taking one out only hides it, because old workouts still need it.

### Review of a member's own program

Members choose from the whole library. Exercises that the site's own programs don't use have their type, level, painful areas and who should not see them in `src/data/ownExtras.ts`, which the trainer approved. A new exercise in the library needs a row there, or `ownProgram.test.ts` fails.

While a member builds a program, `src/lib/review.ts` checks it in the browser against fixed rules, without AI: sets, balance, recovery, level and health, reps and rest, time and order. Every limit is a named number at the top of that file. A remark is high, middle or low and always has a button that fixes it, and `review.test.ts` checks that those buttons lead from any program to the A. The site's own programs must never get a high remark, so run that test after changing a rule or a program. Saving is always possible; a high remark only asks once more. Nothing of the review is stored.
