# Website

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
