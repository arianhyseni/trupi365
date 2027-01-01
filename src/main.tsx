import '@fontsource-variable/geologica/crsv.css';
import './styles.css';
import './posters.css';
import './light.css';
import './toasts.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter, unstable_HistoryRouter as HistoryRouter } from 'react-router';
import { App, loadPublicPart } from './App';
import { hasSavedSession } from './account/supabase';
import { chosenLanguage, lang } from './i18n';
import { replaceFailedPictures } from './lib/pictureFallback';
import { addressIn, createEnglishHistory, fromEnglish } from './i18n/address';

async function start() {
  document.documentElement.lang = lang;
  const root = document.getElementById('root')!;
  const page = (
    <StrictMode>
      {lang === 'en' ? <HistoryRouter history={createEnglishHistory()}><App /></HistoryRouter> : <BrowserRouter><App /></BrowserRouter>}
    </StrictMode>
  );
  // The build wrote the public pages as a visitor without any choices sees them. Everyone else starts with an empty page.
  const written = root.hasAttribute('data-written');
  if (written && !location.search && !location.hash && !hasSavedSession()) {
    // Without its part, the page would be empty for a moment. If it doesn't load, the app says so.
    await loadPublicPart(lang === 'en' ? fromEnglish(location).pathname : location.pathname).catch(() => {});
    // A text that was changed since the build is put right by React, so that is no error.
    root.removeAttribute('data-written');
    hydrateRoot(root, page, { onRecoverableError: import.meta.env.DEV ? undefined : () => {} });
    return;
  }
  root.replaceChildren();
  if (written) document.head.querySelectorAll('title, link[rel="canonical"], link[rel="alternate"], meta[name="description"], meta[name^="twitter:"], meta[property]').forEach((tag) => tag.remove());
  root.removeAttribute('data-written');
  createRoot(root).render(page);
}

if (import.meta.env.MODE === 'app') void import('./lib/phone').then((phone) => phone.startPhone());
else replaceFailedPictures();

// Sign-in is saved per address, so everyone uses the one without www.
if (location.hostname.startsWith('www.')) location.replace(location.href.replace('//www.', '//'));
// Links in emails and old bookmarks have the Albanian address.
else if (lang === 'sq' && chosenLanguage() === 'en') location.replace(addressIn('en', location));
else void start();
