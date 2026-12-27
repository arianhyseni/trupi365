import { useNewMessages } from '../account/chat';
import chat from '../assets/objects/chat.webp';
import { t } from '../i18n';
import { PicLink } from './Pic';

/** Only on "Java ime" while an answer from Trupi365 waits. The way to write is in "Më shumë" and at the end of every page. */
export function MessagesPad() {
  if (useNewMessages().answers === 0) return null;
  return <PicLink colors="chat" image={chat} size={240} waiting label="Trupi365" title={t('Ke një përgjigje të re')} to="/mesazhet" />;
}
