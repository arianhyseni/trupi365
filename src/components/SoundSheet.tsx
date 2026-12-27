import { useEffect, useRef } from 'react';
import { t } from '../i18n';
import { Beat } from '../lib/beat';
import { kits, type Kit } from '../lib/sounds';
import { Pad } from './Pad';
import { Sheet } from './Sheet';

const looks: Record<Kit, { label: string; icon: string }> = {
  drum: { label: t('Daulle'), icon: 'M7 20c0-4 8-7 17-7s17 3 17 7-8 7-17 7-17-3-17-7ZM7 20v15c0 4 8 7 17 7s17-3 17-7V20M15 26v14M33 26v14M22 16L9 5M27 16L40 5' },
  wood: { label: t('Dru'), icon: 'M9 21h30a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V25a4 4 0 0 1 4-4ZM12 31h24M20 16L38 5' },
  marimba: { label: t('Marimba'), icon: 'M6 8h6v32H6ZM16 11h6v26h-6ZM26 14h6v20h-6ZM36 17h6v14h-6Z' },
  boxing: { label: t('Boks'), icon: 'M8 32a16 16 0 0 1 32 0ZM5 38h38M24 16v-5M20 8a4 4 0 1 1 8 0 4 4 0 0 1-8 0' },
};
const offIcon = 'M7 19h7l10-9v28l-10-9H7ZM32 19l10 10M42 19L32 29';

interface Props {
  /** Null while the sound is off. */
  value: Kit | null;
  onClose: () => void;
}
type Changes = { canBeOff: true; onChange: (value: Kit | null) => void } | { canBeOff?: false; onChange: (value: Kit) => void };

/** The kinds of sound for classes and tests. A tap chooses one and plays it. */
export function SoundSheet({ value, onClose, ...changes }: Props & Changes) {
  const player = useRef<Beat>(null);
  useEffect(() => () => { player.current?.close(); player.current = null; }, []);
  const choose = (kit: Kit) => {
    changes.onChange(kit);
    void (player.current ??= new Beat()).sample(kit);
  };
  return (
    <Sheet title={t('Zëri')} subtitle={<p>{t('Prek një zë për ta dëgjuar.')}</p>} className="sheet--sounds" room="training" onClose={onClose}>
      <div className="pads" role="group" aria-label={t('Zëri')}>
        {kits.map((kit) => <Pad key={kit} {...looks[kit]} aria-pressed={value === kit} onClick={() => choose(kit)} />)}
        {changes.canBeOff && <Pad label={t('Pa zë')} icon={offIcon} aria-pressed={value === null} onClick={() => { player.current?.stop(); changes.onChange(null); }} />}
      </div>
    </Sheet>
  );
}
