# Android app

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
