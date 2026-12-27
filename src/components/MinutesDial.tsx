import { useId } from 'react';
import { minuteOptions, type Minutes } from '../account/options';
import { t } from '../i18n';

const PART = 180 / minuteOptions.length;
const RING = 128;

const point = (angle: number, radius = RING) => [165 - radius * Math.cos((angle * Math.PI) / 180), 162 - radius * Math.sin((angle * Math.PI) / 180)].map((n) => n.toFixed(1));

/** Half a dial with the minutes for one day. */
export function MinutesDial({ value, onChange }: { value: Minutes; onChange: (value: Minutes) => void }) {
  const name = useId();
  return (
    <div className="half-dial">
      <svg viewBox="0 0 330 172" aria-hidden="true">
        {minuteOptions.map((o, i) => {
          const [x, y] = point((i + 0.5) * PART);
          return (
            <g key={o.value} data-on={o.value === value} onClick={() => onChange(o.value)}>
              <path d={`M${point(i * PART + 1.4).join(' ')} A${RING} ${RING} 0 0 1 ${point((i + 1) * PART - 1.4).join(' ')}`} />
              <text x={x} y={y}>{o.label}</text>
            </g>
          );
        })}
      </svg>
      <p aria-hidden="true"><b>{value}</b>{t('minuta në ditë')}</p>
      {/* The same choice for the keyboard and screen readers. */}
      <fieldset className="visually-hidden">
        <legend>{t('Sa minuta ke në ditë?')}</legend>
        {minuteOptions.map((o) => <label key={o.value}><input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />{o.label}</label>)}
      </fieldset>
    </div>
  );
}
