# Trupi365 (trupi365.com)

Albanian fitness website and Android app: home and gym workouts. Owner and trainer: Arian Hyseni.

## Working rules
- Every push to `main` goes live. Work on a branch and open a pull request.
- This repository is public. No passwords, private keys or personal data, also not in commits or pull requests.
- Before changing a part, read its file in `docs/map/` (list below).
- Training content and rules are approved by the trainer. Ask him before changing a rule, a dose or a limit.
- Notes on a new or changed part go into its file in `docs/map/`, in the same pull request. Add to this file only what every task needs.
- New personal or health data: the privacy page, the page for deleting an account and the health declaration must say the same as the code.
- Run new migrations in the Supabase SQL Editor before pushing code that needs them. A new table that members write to needs the policy for the second step and a limit of rows.
- Never show prices or ways to pay in the Android app.

## Stack
- Vite + React + TypeScript, Supabase, Cloudflare Workers (`wrangler.jsonc`, `worker/index.ts`), Capacitor for Android (`android`).
- `npm run dev`, `npm test`, `npm run build` (type check, build, written public pages), `npm run build:app` (pages for the app).

## Used everywhere
- Every text is Albanian inside `t('...')` or `<Rich text="..." />`, with its English in `src/i18n/en.ts`. New addresses go in `src/i18n/address.ts`.
- Parts that load later use `lazyPart`, never React's `lazy`.
- Short alerts only through `toast()` in `src/lib/toast.ts`.
- A color that is not a variable needs a light one in `src/light.css`.
- Public pages must also render without a browser: no `window` or `localStorage` outside effects.

## Where things are
- Folders and the basics: `README.md`.
- `docs/map/training.md`: rhythm and breathing, warm-up and stretches, landing, rest days, the guide on "Java ime", activities, running, splits, the order of the week, muscles worked, the starting test
- `docs/map/own-programs.md`: building a program, its review, templates and phases
- `docs/map/progress.md`: goal, weight, records, reports, measurements, sleep, the year, workouts from a watch
- `docs/map/accounts-admin.md`: Supabase, two-step sign-in, the admin panel, pictures of members, messages, "Njohuritë"
- `docs/map/texts-and-screens.md`: languages, sounds, alerts, help balloons, the first day at the gym, swimming (hidden), light and dark
- `docs/map/android.md`: building the app, releases on Google Play, what only the app does, pages for the stores
- `docs/map/website.md`: search engines, written pages, hosting
