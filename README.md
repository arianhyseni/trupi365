# Trupi365

Albanian fitness website: home and gym workouts. The first phase is the website, the apps come later.

## Run it

```
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` type-checks and builds the site into `dist`.

## Where things are

- `src/data`: exercises, weekly plans, sports and exercise details
- `src/lib`: calculations (weekly sets, one-rep max, search, movement timing), with tests
- `src/account`: sign-in, saved answers and the connection to Supabase
- `src/admin`: the admin panel, at `/admin`
- `src/components` and `src/pages`: the screens
- `src/styles.css`: all styles
- `src/light.css`: the light version. The other style files hold the dark one. A color that is not a variable needs a light one here too.

Sign in with Google uses Google's own button (`src/account/google.ts`) and hands its answer to Supabase. The client ID is public and lives in that file. The same ID must be listed under Authentication, Sign In / Providers, Google in Supabase, and Google only accepts it from the addresses listed for it in Google Cloud.

A workout in progress is kept in the browser (`src/account/workouts.ts`) and goes to the database when the member finishes it. A guided class is kept the same way for six hours (`src/account/openClass.ts`). Moving figures are listed in `src/data/figures.ts`. Exercises that are only in the library are in `src/data/moreExercises.ts`, and each names one of the movement speeds in `src/data/motions.ts`. Cardio such as the treadmill has minutes instead of sets (`isCardio` in `src/data/ownExtras.ts`): it colors the body but never counts as sets.

The exercise search is the same on `/ushtrimet`, in "Shto ushtrime" and in the admin panel (`src/lib/search.ts`). Other words for an exercise, muscle or equipment go in `src/data/searchWords.ts`. They are only searched, never shown.

An exercise gets its own page when it has an entry in `src/data/exerciseDetails.ts`.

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

## Languages

The site is in Albanian, and in English under `/en`. The address decides the language when the page loads (`src/i18n/index.ts`). The language button keeps the choice on the device, and on the account for emails.

- Write every text in Albanian inside `t('...')`, or `<Rich text="..." />` when it has bold words or links. Add its English text to `src/i18n/en.ts`. The type check fails when it is missing, and `npm test` finds Albanian texts outside `t`.
- Links and routes use the Albanian address. A new page or `?name` gets its English word in `src/i18n/address.ts`.
- Admins can word any Albanian text differently on "Fjalët" (`/admin/fjalet`). The changes are in the table `text_edits`, by the text in the code, and `src/i18n/wording.ts` puts them on top before the first page shows. "Ndrysho një fjalë kudo" there changes a word in every text at once, each of its forms on its own (`formsOf` in `src/lib/wording.ts`). So when a text changes in the code, its change in the table no longer counts: look there first, and put the trainer's wording in the code. A new part of `src/i18n/en.ts` also needs a name in `src/admin/TextsPage.tsx`.
- Exercises have `name` and `english` next to each other. In English, `name` already is the English one, and the address of the page comes from it.

## Sounds

Classes and the starting test play the kind of sound the member chose under "Zëri" (`src/lib/sounds.ts`, kept on the device). Each kind has four short files in `src/assets/sounds`: `first` (the first of 8 beats), `beat`, `countdown` and `signal`. `src/lib/beat.ts` plays them at the speed of the class. They are our own, made with code, so they need no licence.

## Alerts

`toast()` in `src/lib/toast.ts` shows a short alert over any page, also over an open window (`src/components/Toaster.tsx`, `src/toasts.css`). Its looks: `saved`, `undo`, `error`, `ready` (an object rises behind the card), `progress` (the card fills up), `ping` (a message) and `win`.

- After saving a workout or an activity, use `useSavedToast`: it picks between a win, the progress of the week and a plain "U ruajt".
- What a member deletes can be taken back for 10 seconds, through `offerUndo` in `src/account/undo.ts`. Nothing waits: the row is deleted at once and saved again with the same id. A deletion that can't be taken back must keep saying so before it happens.
- An error stays beside its form. `FormError` shows an alert as well only when that place is out of sight.
- No alert for a new message comes during a workout, a class or the questions.

## Help balloons

New members are led over "Java ime", their first workout and their first class. The steps are in `src/data/tours.ts`, each with the selector of what it points at, so change it there when that part of the page gets another class. A step whose target is not on the page is left out. A tour opens once by itself, on this device, for members without a saved workout (`src/lib/help.ts`), and "Si funksionon?" on "Java ime" starts all of them again.

## The first day at the gym

`/dita-e-pare` tells beginners what to bring and where to start. "Java ime" offers it to beginners who train at the gym, until their first saved workout (`src/lib/firstDay.ts`). The warm-up minutes and the advice on the first weight come from the program, so they change with it.

## Swimming

Swimming is hidden, but its exercises, sample week, pictures and texts are still in the code. To bring it back:

- Set `SHOW_SWIMMING` in `src/data/swimming.ts` to `true`.
- Add `swimming` to `parts` in `src/i18n/en.ts`, with a name in `src/admin/TextsPage.tsx`, so admins can word its texts.
- Mention it again in the description of the site (`index.html` and `src/main.tsx`) and in the walking advice (`cardioAdvice` in `src/lib/program.ts`), if wanted.

The database still accepts swimming as a sport, a goal and a place.

## Pages for the app stores

Google Play asks for two public addresses: the privacy policy (`/en/privacy`) and a page where people can delete their account without the app (`/en/delete-account`, in `src/pages/DeleteAccountPage.tsx`). Its `#part` covers deleting only some data. When a feature keeps new data, add it to both pages.

## Android app

The app is this site inside an Android shell made with Capacitor, in `android`. The pages lie inside the app, so a change of the site reaches members of the app only with a new version of it.

- `npm run build:app` builds the pages (Vite mode `app`, into `dist-app`) and copies them into `android`. Then `./gradlew assembleRelease -PversionCode=2 -PversionName=0.2` in `android` makes the file to install. It needs Node 24, Java 21 and the Android SDK.
- `src/lib/phone.ts` holds what only the app does: the back button, the color behind the clock, pages for a new tab, and sharing a picture. Elsewhere, `inApp` (`src/lib/app.ts`) tells the two apart. The app has no admin panel.
- The pages open under the address `https://trupi365.com`, so links in emails lead to the website.
- Google refuses its website button inside apps, so the app shows the phone's own list of accounts (`src/account/googleInApp.ts`). For that, Google Cloud needs an Android client with the app ID and the SHA-1 of every key the app is signed with, also the one Google Play signs with.
- New versions go to the closed test on Google Play through GitHub: write `android/release-notes.txt` (Albanian, at most 500 characters) and merge. That starts the workflow "Google Play", which builds `main` and waits until the owner approves it. Merge the notes last, when everything for the version is on `main`. When a version asks for new Android permissions, the owner rejects that run and "upload as a draft" is started by hand instead: Play Console shows its forms for them only after the upload, and the draft is sent from there. The default of a start by hand only tests the connection. The signing key is in the environment `google-play`, which only `main` can use; Google trusts that environment's token, so no Google password is stored. Packages never run beside the key.
- By hand instead, `scripts/app.ps1` (PowerShell 7) does the whole build from `main` and signs it: `.\scripts\app.ps1 -SetupSigning` once makes the key, then `.\scripts\app.ps1` writes the `.aab` to `release`. The key and its password are on the owner's computer and in that GitHub environment, nowhere else.
- `android/keystore.properties` names the signing key and is never in git. Android only updates an app with the same key.
- Without internet the app shows copies of what it last read (`src/account/offline.ts`), and keeps workouts until they can be sent (`src/account/unsent.ts`, `change` in `src/account/workouts.ts`). Everything else that is saved still needs internet. The copies go when the member signs out. The website has none of this, because a computer may be shared.
- Reminders come from the phone itself (`src/lib/reminders.ts`, `src/lib/phoneReminders.ts`), with no server. They are planned again whenever "Java ime" opens and after a workout, for 28 days. After 7 and 14 days without a workout, that day's reminder is a friendly word about coming back.
- `./gradlew assembleRelease -PtryOut …` makes a second app (`com.trupi365.app.test`, green icon) that lives next to the one from Google Play, to try something out. Google sign-in doesn't work in it.
- Never show prices or ways to pay in the app: packages are sold on the website.

## Database

Supabase holds the accounts. `supabase/migrations` has the tables and access rules, and `supabase/tests` checks that members can only reach their own rows. Run new migrations in the SQL Editor of the trupi365 project before pushing code that needs them.

### Two-step sign-in

Every member can turn it on under "Profili im": a code from an app on their phone after the password or Google (`src/components/SecondStep.tsx`). The sign-in then has the status `code` in `AuthProvider` until the code is right. The database holds it too: `second_step_done()` refuses a session without the code, in a restrictive policy on every table with rows of members and in the functions that pass by the policies. A new table needs that policy, and a test fails without it.

A member who lost the phone writes to us from their own address, and the super admin presses "Hiq hapin e dytë" beside the member. When the super admin loses the phone, run this in the SQL Editor: `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'THE ADDRESS')`.

### Admin panel

Everyone in the `admins` table sees "Admin" in the menu. Every admin function in the database checks the role itself and writes changes to `admin_log`. Health answers are never shown there. The super admin can also delete members and choose other admins.

The first super admin needs an account with a confirmed email. Add them once in the SQL Editor, and don't save the address in this repository:

```sql
insert into public.admins (user_id, role)
select id, 'super' from auth.users where email = 'THE ADDRESS' and email_confirmed_at is not null
on conflict (user_id) do update set role = 'super';
```

Admins must turn on the second step at sign-in (see below). `my_admin_role()` is null until the session has it (`aal2`), so every admin function, the files of "Njohuritë" and the Edge Functions stay closed. `my_admin_account()` gives the role before the code, only so the page can ask them to connect a phone.

Every table that members write to has a limit of rows for each member (`limit_own_rows`). Give a new table one too.

English exercise names, steps and visibility changed in the panel are in `exercise_edits`, Albanian names with the other texts in `text_edits`. They replace the texts in the code. Doses and program rules are only in the code.

Every member has a `member_number` from the database. It picks among equally good exercises (`equals` in `src/data/fitnessProgram.ts`), so members with the same answers get different programs. More exercises in `equals` mean more different programs.

### Splits

`src/data/splits.ts` holds the ways to divide a Fitnes week, with the workouts for each number of days. `profiles.split` keeps what a member chose, and is empty while they follow the suggestion. A chosen split that no longer fits the member gives way to the suggested one. A workout with its own `dose` (heavy, light or medium) needs a name that no other kind of day has, because past weights are matched by that name.

### The first look at the program

After the questions, `/fillimi/programi` asks how the days are split (or whether to jump, for classes and functional training), shows the program with its reasons, and asks whether the member likes it. "Ushtrimet" on "Java ime" opens the last step again.

What the member replaces, takes out or adds is kept in `profiles.program_edits`, and `src/lib/programEdits.ts` puts it on top of the program each time it is built. So the program goes on adapting, unlike a copy in "Programi im". A change is kept by its workout and its place there, not by the exercise, and one that no longer suits the member is left out. The name of the workout is part of it, so changes made in one split wait there when the member chooses another. The floor part of an aerobics class gets its changes in `src/lib/aerobics.ts`, because the class is played from it.

### Sleep

Sleep notes (`sleep_notes`) need a row in `sleep_consent`, and deleting that row deletes every note. No admin function reads them, and the privacy page says so: change both together. Times are the member's own clock, without a time zone. The advice rules are in `src/lib/sleep.ts`, and the page shows only the first one that fits.

### Pictures of members

Members choose one of 40 drawn people on "Profili im". `profiles.avatar` keeps which one, such as `f-25-3`: woman, 25 to 34, the third one. The pictures are in `src/assets/avatars` (320 px, made with Gemini), and `src/data/avatars.ts` finds them.

### Goal and progress

The page `/progresi` reads the saved workouts and the weight notes (`weight_notes`, one a day at most). `src/lib/goal.ts` has its rules: who may aim for a weight, the lowest one, and how an exercise is compared from week to week. Two triggers keep `profiles.weight_kg` the same as the newest note, so a weight typed on "Profili im" is a note too. No admin function reads the notes or the target weight, and the privacy page says so: change both together.

### Records, reports and measurements

In `workouts.exercises`, `sets` holds only the sets that count, so nothing else has to filter them. Warm-ups are next to them in `warmUps`. A set may have a `type` (`drop` or `failure`) and an `rpe` from 6 to 10, and an exercise a `note` and a `superset` number that it shares with its partners. A drop set never lowers the next weight. Weights are always saved in kilograms: `src/lib/units.ts` turns them into pounds for members who chose them, on the device only. The rest clock (`src/lib/restChoice.ts`) is kept on the device too. The words, tiredness and energy a member adds on the summary page are the columns `note`, `tiredness` and `recovery`. No admin function returns them, and the privacy page says so: change both together.

Walks, runs and the other activities in `src/data/activities.ts` are saved as a workout with one exercise of the kind `clock`, with `seconds` and maybe `meters`. They come on top of the week and never take the place of a planned workout. The warm-up steps are in `src/lib/warmUp.ts`, with the one light set that each planned workout puts before its first exercise with a weight (`light` on the set, whose weight follows the working weight until it is ticked), and the plates in `src/lib/plates.ts`.

`src/lib/records.ts` says what a record is: more weight, else more repetitions with this weight or more, else more seconds. The first workout with an exercise breaks none. The estimated maximum comes from sets of up to 12 repetitions. Repetitions for each side count twice in the total weight, and the weight counts the way the member typed it. `src/lib/reports.ts` has the weeks, months and the balance of push and pull, which uses the trainer's rule in `src/lib/pushPull.ts`. The pages are in `src/pages/ReportPages.tsx`.

Body measurements (`measurements`) need a row in `measurement_consent`, and deleting that row deletes every one. No admin function reads them and no program uses them, and the privacy page says so: change both together.

### The year

The page `/viti` draws the year as the number 365, one square for each day, from the saved workouts alone. `src/lib/year.ts` has its rules: the order of the squares, the extra one in a leap year, the colors and the strongest month. It has a button for every year with a saved workout. From December members can share a picture of it, also of earlier years, which `src/lib/yearCard.ts` draws in the browser. It names the weight lifted and two exercises. Keep the member's own weight, measurements, health and sleep off it.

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

### The order of the week

"Java ime" follows the order of the workouts, not only the weekday (`planWeek` in `src/lib/weekDone.ts`). A finished workout stands on the day it was done, and the others take the training days that are left, so a missed one comes first. HIIT keeps a day between two classes. Days before the member joined (`profiles.program_from`) never count as missed. A travel workout takes the place of the next one, and ready workouts never count.

### Muscles worked this week

"E bëra" on "Java ime" colors the body from this week's saved workouts, with the set counting of the plan. The rules are in `src/lib/weekDone.ts`. A class has only its time as a result, so its exercises are saved next to it as `moves` in `workouts.exercises`. A class without them, such as one from before 28 December 2026, gets the usual muscles of its kind.

### Starting test

The page `/testi` holds a test that members can do alone at home. It is never required, and "Java ime" offers it to those who may do it, again after four weeks. The numbers are in `src/data/startTest.ts`, the instructions in `src/data/testSteps.ts` and the rules in `src/lib/startTest.ts`: who may do which part, the level, and the push-up to start with. The approved draft is https://claude.ai/artifact/4VBoLNo9YhZiVL8NyaVF8f, so keep it the same as the code.

Saving a test writes `fitness_tests` (one row a day at most) and, when they change, `profiles.level` and `profiles.push_start`. The level only goes down by itself. With `push_start`, the program gives no harder push-up than the test showed, until the workouts move the member up. A HIIT class has no wall push-up, so it gives knee push-ups instead. No admin function reads the tests, and the privacy page says so: change both together.

### Messages

Members write to the team at `/mesazhet`, and any admin answers at `/admin/mesazhet`. Each member has one conversation, in the table `messages`. Members read and delete only their own, and never see which admin answered; new messages only come in through `send_message` (at most 5 in 24 hours for each member) and `admin_answer`. Under a conversation, any admin can stop the messages of that member (`admin_stop_messages`, table `message_stops`): the member then reads the conversation but can't write, and everything else in the account works as before. Opening a conversation marks it as read, and `new_messages` counts what waits for the dots in the menu and on "Java ime". An email says that a message or an answer waits, never what it says: after saving, the page calls the Edge Function `supabase/functions/message-email`, which asks `message_email` in the database who gets it (one email for each side until they open the conversation) and sends it with Resend. It needs the secret `RESEND_API_KEY` and is deployed by hand like `read-sources`. Without them the messages work as before, only without emails.

### Knowledge

On "Njohuritë" (`/admin/njohurite`) admins add files, links and notes. There are two ways to read them, and both end in the `proposals` table:

- By itself: the Edge Function `supabase/functions/read-sources` sends the source to Claude as a message batch, paid with the trainer's own API key in the function secret `ANTHROPIC_API_KEY`. It starts when the super admin adds a source. The page asks every minute whether it is done, and also when it is opened later. `reading_limit()` in the database is the most it may cost in a calendar month. Books are cut into parts of 150 pages in the browser. The function is not part of the build: after a change, paste the file into the function `read-sources` in the Supabase dashboard and deploy it, with "Verify JWT" on.
- By hand, when that secret is missing or the money has run out: Claude reads the new sources when the trainer asks in the project, adds its proposals in the SQL Editor, and sets `read_at` of the source.

The super admin approves, changes or declines each one, and can take it back. The number on the page is the `id` of the proposal. Fill in `advice` (`yes` or `no`) and `advice_why` too: the page shows them, and the super admin can accept all advice at once.

An accepted option has to be built. The super admin presses "Ndërtoje" beside it: the Edge Function `supabase/functions/build-idea` starts a scheduled task of the project on claude.ai, which opens a new conversation there and builds the idea. The function needs the secrets `BUILD_FIRE_URL` and `BUILD_FIRE_TOKEN`, from the API trigger of that task, and is deployed by hand like `read-sources`. Without them the page says to ask in the project. The page follows the work on GitHub (`src/admin/building.ts`): put `<!-- trupi365-idea: 28 -->`, with the number of the idea, in the description of the pull request that finishes it. Once that is merged, the page sets `built_at`. For an idea that was not started with the button, set `built_at` by hand.

- `kind = 'rule'`, `change = {"rule": "rest.strength", "value": 180}`: a number from `src/data/programRules.ts`, or two for repetitions. Numbers outside its limits are ignored.
- `kind = 'exercise'`, `change = {"exercise": "weightedPlank", "beside": ["plank"], "load": "hold", "needs": ["gym"], "avoid": ["back"]}`: an exercise from `src/data/moreExercises.ts` that some members get instead of the ones in `beside`. Always fill in `avoid`, the painful areas that rule it out.
- `kind = 'option'`, no `change`: something new for the site, which still has to be built.

`src/lib/programChanges.ts` puts the approved changes on top of the rules in the code. Rules for pain, pregnancy, the weeks after a birth and ages from 65 are only changed in the code. Write titles and reasons in Albanian and in own words, with the page of the source in `origin`, and never copy text from books.

"Shkarko njohuritë" on the same page saves the rules in the code and the approved proposals in one file (`src/admin/knowledgeFile.ts`): a page to read, or JSON for another site. The rules in words are in `src/data/knowledge`, one file for each language, with the numbers read from the code. When a rule changes, change its words there too. In the JSON, ids stay the same. Raise `VERSION` when a site that reads it has to change.

### Workouts from a watch

The Android app reads them from Health Connect, where Zepp, Samsung Health, Garmin and others put them, so no maker needs a link of its own. Members connect under "Profili im", "Ora jote", after agreeing (`src/components/WatchForm.tsx`).

- `src/lib/watch.ts` has the rules, `src/lib/phoneWatch.ts` reads from the phone, and `src/account/watch.ts` saves. The app looks when it opens, at most every 5 minutes, and on "Kontrollo tani". It never reads in the background.
- A recording becomes a workout in the calendar, or joins one the member wrote down that day. Its row in `watch_workouts` stays after the workout is deleted, empty, so it does not come back. Taking back the consent deletes what the watch measured and keeps the workouts.
- The speed is counted from distance and time, because some apps write a wrong one.
- The limits of easy, moderate and hard in `src/lib/watch.ts` were approved by the trainer. Members with heart medicine, a heart condition or a pregnancy don't see them.
- The app asks Android for six permissions, all for reading. The health declaration in Google Play, the privacy page and `android/app/src/main/assets/watch-data.html` (Health Connect shows it) must say the same.

## Search engines

Google finds the public pages: the first page, the exercises, a page for each part of the body and for home (`areaPages` in `src/data/bodyAreas.ts`), sign-in and the legal pages.

- `npm run build` ends with `scripts/prerender.mjs`. It renders those pages with the same components (`src/prerender.tsx`) and writes them as HTML, in both languages, with `sitemap.xml` and the redirects from the name of an exercise in the other language. The app then continues on the written page. So a public page must also render without a browser: no `window` or `localStorage` outside effects, and a third argument for `useSyncExternalStore`.
- Changes from the admin panel (texts, steps, hidden exercises) are read during the build, so they reach the written pages with the next update of the site. Visitors see them at once, because the app has the newest ones.
- `src/components/PageHead.tsx` holds what Google and shared links show: title, description, the page in the other language. A new public page needs it, a place in `writePages` and in `loadPublicPart` (`src/App.tsx`).
- `worker/index.ts` sends every other page as an empty one that the app fills, marked `noindex`. An address without a page gets the status 404.
- `public/share.jpg` and `share-en.jpg` are the pictures of shared links.

## Hosting

Cloudflare Workers serves the built files on trupi365.com, set up in `wrangler.jsonc`. Every push to `main` goes live.

An update replaces the built files, and pages that are still open ask for the old ones. Three things keep them from going blank:

- `worker/index.ts` answers "not found" for a missing file under `/assets/`. If it sent a page in its place, the browser would keep that for a year.
- `public/reload.js` opens the page again, a few times at most, when a file it starts with is missing, the English texts included. Its two texts are in the file itself.
- `lazyPart` does the same, once a minute at most, for parts that load later. Use it instead of React's `lazy`. When a part still does not open, `PageProblem` shows a message.

A tab that stays open keeps running the old version. `useNewVersion` looks for a newer one when someone comes back to the tab or changes page, and loads it with the next change of page, so nothing half filled in is lost.

## Light and dark

`public/theme.js` puts `data-theme` on the page before it shows. Without a choice, the site follows the visitor's phone or computer. The switch in the menu saves the choice in this browser. What is drawn on a canvas asks `useTheme`.

## Good to know

- This repository is public. Keep passwords, private keys and personal data out of it, including the history.
- The training content is a draft until the trainer approves it.
- `src/assets` holds the 3D figures. The sport colors and texts are in `src/data/sportLooks.ts`. The sport sets the page color through `--h` in `src/styles.css`.
- The still picture of every figure in `src/assets/figures` is there twice: the WebP original, and a much smaller AVIF copy. The app has only the AVIF one. The website shows it too, and gives the WebP file to browsers from before AVIF (`src/lib/pictureFallback.ts`). The moving pictures stay WebP, because as lighter AVIF they flickered. After adding or changing a still WebP file, delete its old AVIF copy and run `python3 scripts/light-figures.py`.
- The parts of the body in the exercise library are in `src/data/bodyAreas.ts`. Their pictures in `src/assets/muscles` are drawn with `src/lib/body3d.ts`.
- Muscle shapes and body model: see `THIRD_PARTY_NOTICES.md`.
