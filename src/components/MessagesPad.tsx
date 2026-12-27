import { useNewMessages } from '../account/chat';
import { t } from '../i18n';
import { PadLink, padIcons } from './Pad';

/** Only on "Java ime" while an answer from Trupi365 waits. The way to write is in "Profili im" and at the end of every page. */
export function MessagesPad() {
  if (useNewMessages().answers === 0) return null;
  return <PadLink label={t('Përgjigje')} icon={padIcons.message} waiting aria-label={t('Ke një përgjigje të re')} to="/mesazhet" />;
}
