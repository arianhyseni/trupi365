# Progress and body data

### Sleep

Sleep notes (`sleep_notes`) need a row in `sleep_consent`, and deleting that row deletes every note. No admin function reads them, and the privacy page says so: change both together. Times are the member's own clock, without a time zone. The advice rules are in `src/lib/sleep.ts`, and the page shows only the first one that fits.

### Goal and progress

The page `/progresi` reads the saved workouts and the weight notes (`weight_notes`, one a day at most). `src/lib/goal.ts` has its rules: who may aim for a weight, the lowest one, and how an exercise is compared from week to week. Two triggers keep `profiles.weight_kg` the same as the newest note, so a weight typed on "Profili im" is a note too. No admin function reads the notes or the target weight, and the privacy page says so: change both together.

### Records, reports and measurements

In `workouts.exercises`, `sets` holds only the sets that count, so nothing else has to filter them. Warm-ups are next to them in `warmUps`. A set may have a `type` (`drop` or `failure`) and an `rpe` from 6 to 10, and an exercise a `note` and a `superset` number that it shares with its partners. A drop set never lowers the next weight. Weights are always saved in kilograms: `src/lib/units.ts` turns them into pounds for members who chose them, on the device only. The rest clock (`src/lib/restChoice.ts`) is kept on the device too. The words, tiredness and energy a member adds on the summary page are the columns `note`, `tiredness` and `recovery`. No admin function returns them, and the privacy page says so: change both together.

Walks, runs and the other activities in `src/data/activities.ts` are saved as a workout with one exercise of the kind `clock`, with `seconds` and maybe `meters`. They come on top of the week and never take the place of a planned workout. The warm-up steps are in `src/lib/warmUp.ts`, with the one light set that each planned workout puts before its first exercise with a weight (`light` on the set, whose weight follows the working weight until it is ticked), and the plates in `src/lib/plates.ts`.

`src/lib/records.ts` says what a record is: more weight, else more repetitions with this weight or more, else more seconds. The first workout with an exercise breaks none. The estimated maximum comes from sets of up to 12 repetitions. Repetitions for each side count twice in the total weight, and the weight counts the way the member typed it. `src/lib/reports.ts` has the weeks, months and the balance of push and pull, which uses the trainer's rule in `src/lib/pushPull.ts`. The pages are in `src/pages/ReportPages.tsx`.

Body measurements (`measurements`) need a row in `measurement_consent`, and deleting that row deletes every one. No admin function reads them and no program uses them, and the privacy page says so: change both together.

### The year

The page `/viti` draws the year as the number 365, one square for each day, from the saved workouts alone. `src/lib/year.ts` has its rules: the order of the squares, the extra one in a leap year, the colors and the strongest month. It has a button for every year with a saved workout. From December members can share a picture of it, also of earlier years, which `src/lib/yearCard.ts` draws in the browser. It names the weight lifted and two exercises. Keep the member's own weight, measurements, health and sleep off it.

### Workouts from a watch

The Android app reads them from Health Connect, where Zepp, Samsung Health, Garmin and others put them, so no maker needs a link of its own. Members connect under "Profili im", "Ora jote", after agreeing (`src/components/WatchForm.tsx`).

- `src/lib/watch.ts` has the rules, `src/lib/phoneWatch.ts` reads from the phone, and `src/account/watch.ts` saves. The app looks when it opens, at most every 5 minutes, and on "Kontrollo tani". It never reads in the background.
- A recording becomes a workout in the calendar, or joins one the member wrote down that day. Its row in `watch_workouts` stays after the workout is deleted, empty, so it does not come back. Taking back the consent deletes what the watch measured and keeps the workouts.
- The speed is counted from distance and time, because some apps write a wrong one.
- The limits of easy, moderate and hard in `src/lib/watch.ts` were approved by the trainer. Members with heart medicine, a heart condition or a pregnancy don't see them.
- The app asks Android for six permissions, all for reading. The health declaration in Google Play, the privacy page and `android/app/src/main/assets/watch-data.html` (Health Connect shows it) must say the same.
