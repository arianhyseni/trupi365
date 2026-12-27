import { useNewMessages } from '../account/chat';
import { t } from '../i18n';
import { PadLink, padIcons } from './Pad';

/** The way to write to Trupi365, with a dot while an answer waits. */
export function MessagesPad() {
  const waiting = useNewMessages().answers > 0;
  return <PadLink label={waiting ? t('Përgjigje e re') : t('Na shkruaj')} icon={padIcons.message} waiting={waiting} to="/mesazhet" />;
}
