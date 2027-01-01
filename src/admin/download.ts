import program from '../assets/objects/program.webp';
import { t } from '../i18n';
import { toast } from '../lib/toast';

/** Saves a text as a file on the device. */
export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** Says that the browser got the file. */
export const fileReady = (name: string) => toast({ look: 'ready', image: program, title: t('Skedari u shkarkua'), text: name });
