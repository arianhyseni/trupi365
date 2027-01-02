# Training rules

## Rhythm and breathing

Exercises lifted with a weight show when to breathe (`src/components/Rhythm.tsx`). Members don't see seconds, because the trainer says nobody follows them. `src/data/liftRhythm.ts` has the seconds and the exercises, each with what its figure does first, and the figures move in that rhythm. A new exercise with a weight needs a place there, or on the list of exceptions in `liftRhythm.test.ts`.

## Warm-up and stretches

Every workout opens with a warm-up and ends with stretches. The moves, times and lists are in `src/data/warmUpCoolDown.ts`, approved by the trainer, and `src/lib/guide.ts` picks them by the half of the body the workout trains, by pain and by age. `GuidePlayer.tsx` leads both. The warm-up shows in `TrainingPage.tsx` before the first exercise. The workout is saved first, and then `StretchPage.tsx` opens. Both can be skipped and neither counts as sets. For the second leg or arm the figure turns to the other side. Aerobics and HIIT classes have their own warm-up and cool-down, with the same figures for the long stretches.

## Landing a jump

Jumps done one at a time show how to land: softly, with the knees in line with the toes (`src/components/Landing.tsx`). The trainer wants no pause after the landing. `src/data/landing.ts` lists the jumps. A new jump needs a place there, or on the list of exceptions in `landing.test.ts`.

## Rest days

"Java ime" offers two or three things for a day without a workout (`src/lib/restDay.ts`, shown by `src/components/RestDay.tsx`). The trainer approved the rules on 28 December 2026, so ask before changing them. Classes started there are saved under the names in `extraClassNames`, and never count as a planned workout.

### A walk with faster minutes

The window of "Ecje e shpejtë" lets members choose a walk with 1 minute fast and 3 easy, led by a clock at `/ecja` (`src/lib/fasterWalk.ts` has the minutes and the timeline). It is saved as the activity `activity-walk-faster`, so it comes on top of the week. It takes turns with the steady walk: on the day of one and the day after, only the steady walk is offered.

## The guide on "Java ime"

One short message at the top of "Java ime" follows the member from the first workout to the goal: too much training, back after a break, something reached, nothing changing, or the next step. `messageFor` in `src/lib/memberGuide.ts` has the order and every number, approved by the trainer on 01/01/2027 in [the rules](https://claude.ai/artifact/UsoY24eAfL96fyWVxdp27g): change both together. It never stops a workout.

- **Back after a break.** `comebackOf` in `src/lib/progress.ts` finds the break, and `stage.returning` takes one set off everything: 7 days away, the first workout; 14 days, one week; 28 days, two weeks. Classes get one round less, or their shortest and slowest form. After 28 days, beginners and those who had not finished them start their four easy weeks again (`programWeek`). Programs that members made stay as they are. Someone who always trains once a week has no break. Weeks with only walks or yoga are one, also for the reminders in the app.
- **"Si zakonisht"** brings the normal workout back, but not from 65, after a birth or with a doctor's yes (`mayTrainAsUsual`).
- What was answered, and the day the goal started, is kept on the device only (`src/lib/guideMemory.ts`). On another device a message can come once more, and the lighter start counts there again. No weight is kept there.
- Walks and yoga are never counted as workouts (`isLight` in `src/data/activities.ts`): a watch brings every walk by itself.
- Something reached is praised for a week. A weight goal counts from the first note, strength from the exercise done in most weeks (after four weeks with it), the others by weeks with two workouts.
- **Posters** (`src/lib/successPoster.ts`, `src/components/SuccessPoster.tsx`) are drawn on the device in two sizes, and only the member shares them. Never put a name, the weight of the body or health on them. The scenes in `src/assets/success` are 3D renders. A new number of weeks needs a new one; workouts without their own number use the cup.

## Activities

`/aktivitetet` shows every sport and activity to every member, at every level. Nothing is hidden for health or level: `cautionsFor` in `src/lib/cautions.ts` lists what speaks against an activity today, `src/components/Before.tsx` shows it before the start, and the member decides. Only pregnancy and a missing doctor's yes stop the start (`mustAsk`), like everywhere on the site. What the site offers by itself on a rest day stays stricter. Classes and workouts started here are saved under the names in `extraClassNames`, on top of the week.

`src/lib/runLoad.ts` counts all runs, with the program, written down or from a watch, and says when it is too much for the level.

## The running program

`/vrapimi` leads from zero to 30 minutes of running in nine weeks, after the NHS plan Couch to 5K, and then to 5 km. `src/lib/runPlan.ts` has the runs. Members may start with any of them. `/vrapo` leads one run with a clock. It is saved as the activity `activity-run-plan`, on top of the week, and `step` on the exercise says which of the 27 runs it was. Step 28 is the 5 km: it has no clock, and the member writes down the minutes on `/vrapimi`. A run that was stopped early has no `step`, so the same one comes again.

## The swimming program

`/noti` has six weeks in the pool with three swims each, from 10 to 18 minutes without a stop (`src/lib/swimPlan.ts`). It is reached only from "Aktivitetet" and stays open while swimming is hidden as a sport, a goal and a place. No clock leads it, because a phone stays out of the water: the member reads the swim and marks it afterwards. It is saved as the activity `activity-swim-plan`, on top of the week, with `step` from 1 to 18.

### Splits

`src/data/splits.ts` holds the ways to divide a Fitnes week, with the workouts for each number of days. `profiles.split` keeps what a member chose, and is empty while they follow the suggestion. A chosen split that no longer fits the member gives way to the suggested one. A workout with its own `dose` (heavy, light or medium) needs a name that no other kind of day has, because past weights are matched by that name.

### The first look at the program

After the questions, `/fillimi/programi` asks how the days are split (or whether to jump, for classes and functional training), shows the program with its reasons, and asks whether the member likes it. "Ushtrimet" on "Java ime" opens the last step again.

What the member replaces, takes out or adds is kept in `profiles.program_edits`, and `src/lib/programEdits.ts` puts it on top of the program each time it is built. So the program goes on adapting, unlike a copy in "Programi im". A change is kept by its workout and its place there, not by the exercise, and one that no longer suits the member is left out. The name of the workout is part of it, so changes made in one split wait there when the member chooses another. The floor part of an aerobics class gets its changes in `src/lib/aerobics.ts`, because the class is played from it.

### The order of the week

"Java ime" follows the order of the workouts, not only the weekday (`planWeek` in `src/lib/weekDone.ts`). A finished workout stands on the day it was done, and the others take the training days that are left, so a missed one comes first. HIIT keeps a day between two classes. Days before the member joined (`profiles.program_from`) never count as missed. A travel workout takes the place of the next one, and ready workouts never count.

### Muscles worked this week

"E bëra" on "Java ime" colors the body from this week's saved workouts, with the set counting of the plan. The rules are in `src/lib/weekDone.ts`. A class has only its time as a result, so its exercises are saved next to it as `moves` in `workouts.exercises`. A class without them, such as one from before 28 December 2026, gets the usual muscles of its kind.

### Starting test

The page `/testi` holds a test that members can do alone at home. It is never required, and "Java ime" offers it to those who may do it, again after four weeks. The numbers are in `src/data/startTest.ts`, the instructions in `src/data/testSteps.ts` and the rules in `src/lib/startTest.ts`: who may do which part, the level, and the push-up to start with. The approved draft is https://claude.ai/artifact/4VBoLNo9YhZiVL8NyaVF8f, so keep it the same as the code.

Saving a test writes `fitness_tests` (one row a day at most) and, when they change, `profiles.level` and `profiles.push_start`. The level only goes down by itself. With `push_start`, the program gives no harder push-up than the test showed, until the workouts move the member up. A HIIT class has no wall push-up, so it gives knee push-ups instead. No admin function reads the tests, and the privacy page says so: change both together.

## The page of one exercise

`src/pages/ExercisePage.tsx`. On a phone one part shows at a time: "Si bëhet", "Gabimet" and "Ndërro" (`data-of` on each section, hidden in `src/posters.css`, so the text stays in the written page for search engines). "Gabimet" shows only for exercises with an entry in `src/data/exerciseDetails.ts`. The line about sharp pain shows with every part. On a computer all parts stand one under the other.
