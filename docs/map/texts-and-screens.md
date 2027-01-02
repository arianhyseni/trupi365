# Texts and screens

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

## Java ime on a phone

On a phone, the ways to other pages on "Java ime" (`pads` in `src/components/WeekView.tsx`) wait behind one line, "Diçka tjetër sot?", so the workout of the day stands alone. On a computer they stand beside it.

## Help balloons

New members are led over "Java ime", their first workout and their first class. The steps are in `src/data/tours.ts`, each with the selector of what it points at, so change it there when that part of the page gets another class. A step whose target is not on the page is left out. A tour opens once by itself, on this device, for members without a saved workout (`src/lib/help.ts`), and "Si funksionon?" on "Java ime" starts all of them again.

## The first day at the gym

`/dita-e-pare` tells beginners what to bring and where to start. "Java ime" offers it to beginners who train at the gym, until their first saved workout (`src/lib/firstDay.ts`). The warm-up minutes and the advice on the first weight come from the program, so they change with it.

## Swimming

Swimming is hidden, but its exercises, sample week, pictures and texts are still in the code. To bring it back:

- Set `SHOW_SWIMMING` in `src/data/swimming.ts` to `true`.
- Add `swimming` to `parts` in `src/i18n/en.ts`, with a name in `src/admin/TextsPage.tsx`, so admins can word its texts.
- Mention it again in the description of the site (`index.html` and `src/main.tsx`) and in the walking advice (`cardioAdvice` in `src/lib/program.ts`), if wanted.

The swimming program under "Aktivitetet" does not depend on the switch (see `training.md`).

The database still accepts swimming as a sport, a goal and a place.

## Light and dark

`public/theme.js` puts `data-theme` on the page before it shows. Without a choice, the site follows the visitor's phone or computer. The switch in the menu saves the choice in this browser. What is drawn on a canvas asks `useTheme`.
