import { useState } from 'react';
import { t } from '../i18n';
import { Pad, padIcons } from './Pad';

const reasons = [
  { name: t('Pa kërcime'), text: t('Në shtëpi kërcen vetëm nëse do.'), icon: padIcons.shoe },
  { name: t('Shëndeti'), text: t('Disa pyetje të shkurtra para ditës së parë.'), icon: padIcons.heart },
  { name: t('Kudo'), text: t('Në shtëpi ose në palestër.'), icon: padIcons.house },
  { name: t('Specialist'), text: t('Programet i kontrollon një specialist i forcës dhe kondicionit.'), icon: padIcons.badge },
];

/** Why Trupi365: press an icon and its one sentence appears. */
export function Reasons() {
  const [open, setOpen] = useState(0);
  return (
    <div className="reasons">
      <h2>{t('Trupi yt vendos ritmin')}</h2>
      <div className="pads">
        {reasons.map((r, i) => <Pad key={r.name} label={r.name} icon={r.icon} aria-pressed={i === open} onClick={() => setOpen(i)} />)}
      </div>
      {/* The sentences lie on top of each other, so nothing moves. */}
      <div className="reasons__texts" aria-live="polite">
        {reasons.map((r, i) => <p key={r.name} data-shown={i === open}>{r.text}</p>)}
      </div>
    </div>
  );
}
