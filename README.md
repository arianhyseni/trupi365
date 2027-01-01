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

## Notes on each part

- [`docs/map/training.md`](docs/map/training.md): rhythm and breathing, warm-up and stretches, landing, rest days, the guide on "Java ime", activities, running, splits, the order of the week, muscles worked, the starting test
- [`docs/map/own-programs.md`](docs/map/own-programs.md): building a program, its review, templates and phases
- [`docs/map/progress.md`](docs/map/progress.md): goal, weight, records, reports, measurements, sleep, the year, workouts from a watch
- [`docs/map/accounts-admin.md`](docs/map/accounts-admin.md): Supabase, two-step sign-in, the admin panel, pictures of members, messages, "Njohuritë"
- [`docs/map/texts-and-screens.md`](docs/map/texts-and-screens.md): languages, sounds, alerts, help balloons, the first day at the gym, swimming (hidden), light and dark
- [`docs/map/android.md`](docs/map/android.md): building the app, releases on Google Play, what only the app does, pages for the stores
- [`docs/map/website.md`](docs/map/website.md): search engines, written pages, hosting

## Good to know

- This repository is public. Keep passwords, private keys and personal data out of it, including the history.
- The training content is a draft until the trainer approves it.
- `src/assets` holds the 3D figures. The sport colors and texts are in `src/data/sportLooks.ts`. The sport sets the page color through `--h` in `src/styles.css`.
- The still picture of every figure in `src/assets/figures` is there twice: the WebP original, and a much smaller AVIF copy. The app has only the AVIF one. The website shows it too, and gives the WebP file to browsers from before AVIF (`src/lib/pictureFallback.ts`). The moving pictures stay WebP, because as lighter AVIF they flickered. After adding or changing a still WebP file, delete its old AVIF copy and run `python3 scripts/light-figures.py`.
- The parts of the body in the exercise library are in `src/data/bodyAreas.ts`. Their pictures in `src/assets/muscles` are drawn with `src/lib/body3d.ts`.
- Muscle shapes and body model: see `THIRD_PARTY_NOTICES.md`.
