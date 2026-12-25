# Trupi365

Albanian fitness website: home, gym and swimming workouts. The first phase is the website, the apps come later.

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
- `src/components` and `src/pages`: the screens
- `src/styles.css`: all styles

Sign in with Google uses Google's own button (`src/account/google.ts`) and hands its answer to Supabase. The client ID is public and lives in that file. The same ID must be listed under Authentication, Sign In / Providers, Google in Supabase, and Google only accepts it from the addresses listed for it in Google Cloud.

A workout in progress is kept in the browser (`src/account/workouts.ts`) and goes to the database when the member finishes it. Moving figures are listed in `src/data/figures.ts`.

An exercise gets its own page when it has an entry in `src/data/exerciseDetails.ts`.

## Database

Supabase holds the accounts. `supabase/migrations` has the tables and access rules, and `supabase/tests` checks that members can only reach their own rows. Run new migrations in the SQL Editor of the trupi365 project before pushing code that needs them.

## Hosting

Cloudflare Workers serves the built files on trupi365.com, set up in `wrangler.jsonc`. Every push to `main` goes live. Until launch, `public/_headers` keeps the site out of search engines.

## Good to know

- This repository is public. Keep passwords, private keys and personal data out of it, including the history.
- The training content is a draft until the trainer approves it.
- `src/assets` holds the 3D figures. The sport colors and texts are in `src/data/sportLooks.ts`. The sport sets the page color through `--h` in `src/styles.css`.
- Muscle shapes and body model: see `THIRD_PARTY_NOTICES.md`.
