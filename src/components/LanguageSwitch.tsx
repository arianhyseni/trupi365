import { useLocation } from 'react-router';
import { chooseLanguage, lang } from '../i18n';
import { addressIn } from '../i18n/address';
import { Icon } from './Icon';

const other = lang === 'en' ? 'sq' : 'en';

/** Opens the same page in the other language. The page loads again, because its language never changes while it is open. */
export function LanguageSwitch({ short }: { short?: boolean }) {
  // In English, not even the name of the language is in Albanian.
  const name = other === 'en' ? 'English' : 'Albanian';
  return (
    <a className={short ? 'language' : 'language button button--quiet'} href={addressIn(other, useLocation())} hrefLang={other} lang="en" aria-label={short ? name : undefined} onClick={() => chooseLanguage(other)}>
      <Icon name="globe" />{short ? (other === 'en' ? 'EN' : 'AL') : name}
    </a>
  );
}
