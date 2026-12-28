import { t } from '../i18n';
import { chooseTheme, useTheme } from '../lib/theme';
import { Icon } from './Icon';

/** Changes between the dark and the light version of the site. */
export function ThemeSwitch({ short }: { short?: boolean }) {
  const other = useTheme() === 'light' ? 'dark' : 'light';
  const name = other === 'light' ? t('Pamja e çelët') : t('Pamja e errët');
  return (
    <button type="button" className={short ? 'theme-switch' : 'theme-switch button button--quiet'} aria-label={short ? name : undefined} onClick={() => chooseTheme(other)}>
      <Icon name={other === 'light' ? 'sun' : 'moon'} />{!short && name}
    </button>
  );
}
