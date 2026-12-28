import '@fontsource-variable/geologica/crsv.css';
import './styles.css';
import './posters.css';
import './light.css';
// MOCK
document.documentElement.dataset.theme = localStorage.getItem('trupi365.theme') ?? 'dark';
document.documentElement.dataset.posters = localStorage.getItem('posters') ?? '';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, unstable_HistoryRouter as HistoryRouter } from 'react-router';
import { App } from './App';
import { chosenLanguage, lang, t } from './i18n';
import { addressIn, createEnglishHistory } from './i18n/address';

function start() {
  document.documentElement.lang = lang;
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('Stërvitje në shqip, në shtëpi dhe në palestër. Zgjidh sportin tënd dhe merr javën tënde.'));
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {lang === 'en' ? <HistoryRouter history={createEnglishHistory()}><App /></HistoryRouter> : <BrowserRouter><App /></BrowserRouter>}
    </StrictMode>,
  );
}

// Sign-in is saved per address, so everyone uses the one without www.
if (location.hostname.startsWith('www.')) location.replace(location.href.replace('//www.', '//'));
// Links in emails and old bookmarks have the Albanian address.
else if (lang === 'sq' && chosenLanguage() === 'en') location.replace(addressIn('en', location));
else start();
