import { useState } from 'react';
import { t } from '../i18n';

// Icons are lines on a 48 by 48 grid.
const reasons = [
  { name: t('Pa kërcime'), text: t('Në shtëpi kërcen vetëm nëse do.'), icon: 'M6 35V18c4 4 9 4 11.5 0L21 16l10 10c4 1.5 11 2 11 9ZM6 42h36M24.5 24l3.5-2.5M28.5 28l3.5-2.5' },
  { name: t('Shëndeti'), text: t('Disa pyetje të shkurtra para ditës së parë.'), icon: 'M24 41C12 33 5 26 5 17.5A9.5 9.5 0 0 1 24 14a9.5 9.5 0 0 1 19 3.5C43 26 36 33 24 41ZM10 24h8l4-7 5 12 3-5h8' },
  { name: t('Kudo'), text: t('Në shtëpi ose në palestër.'), icon: 'M6 22L24 7l18 15M11 18.5V41h26V18.5M17 31h14M17 26v10M31 26v10M13.5 28.5v5M34.5 28.5v5' },
  { name: t('Specialist'), text: t('Programet i kontrollon një specialist i forcës dhe kondicionit.'), icon: 'M24 5l5 4 6.4-.4 1.6 6.2 5 4-2.4 6 1.3 6.3-5.5 3.3L33 40l-9-3-9 3-2.4-5.6L7 31.1l1.4-6.3-2.4-6 5-4 1.6-6.2 6.4.4ZM16.5 22.5l5.5 5.5 10-10.5' },
];

/** Why Trupi365: press an icon and its one sentence appears. */
export function Reasons() {
  const [open, setOpen] = useState(0);
  return (
    <div className="reasons">
      <h2>{t('Trupi yt vendos ritmin')}</h2>
      <div className="reasons__icons">
        {reasons.map((r, i) => (
          <button key={r.name} type="button" aria-pressed={i === open} onClick={() => setOpen(i)}>
            <span><svg viewBox="0 0 48 48" aria-hidden="true"><path d={r.icon} pathLength="100" /></svg></span>
            {r.name}
          </button>
        ))}
      </div>
      {/* The sentences lie on top of each other, so nothing moves. */}
      <div className="reasons__texts" aria-live="polite">
        {reasons.map((r, i) => <p key={r.name} data-shown={i === open}>{r.text}</p>)}
      </div>
    </div>
  );
}
