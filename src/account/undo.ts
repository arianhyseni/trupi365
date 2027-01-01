import { t } from '../i18n';
import { toast } from '../lib/toast';

const RESTORED = 'trupi365:rikthyer';

/** Tells open pages to load again, because something deleted came back. */
export function onRestored(listener: () => void) {
  window.addEventListener(RESTORED, listener);
  return () => window.removeEventListener(RESTORED, listener);
}

/** Says that something was deleted, and for a few seconds offers to bring it back. `restore` saves it again. */
export function offerUndo(title: string, text: string | undefined, restore: () => Promise<unknown>) {
  toast({
    look: 'undo', title, text,
    action: {
      label: t('Ktheje'),
      run: async () => {
        await restore();
        window.dispatchEvent(new Event(RESTORED));
        toast({ look: 'saved', title: t('U kthye'), text });
      },
    },
  });
}
