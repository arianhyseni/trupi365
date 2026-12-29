import type { Account } from '../account/data';
import { formatWhole } from '../lib/text';
import { averageHeart, zoneLimits, type WatchWorkout } from '../lib/watch';
import { t } from '../i18n';
import { HeartChart, ZoneRows } from './HeartChart';
import { Icon } from './Icon';

/** The limits by age, or null for members whose heart does not follow them. */
function limitsFor({ profile, health }: Account): { moderate: number; hard: number } | null {
  if (!profile?.birth_year) return null;
  // Medicine for the heart keeps it slow, and in pregnancy it beats faster, so numbers by age would mislead.
  if (health && (health.heart_medicine || health.heart_condition || health.pregnancy)) return null;
  return zoneLimits(new Date().getFullYear() - profile.birth_year);
}

/** What only a watch knows about a workout. */
export function WatchCard({ watch, account }: { watch: WatchWorkout; account: Account | null }) {
  const average = averageHeart(watch.heart);
  const numbers = [[average, t('rrahje mesatarisht')], [watch.kcal, 'kcal'], [watch.steps, t('hapa')]].flatMap(([value, what]) => (typeof value === 'number' ? [[formatWhole(value), what]] : []));
  if (!account || !numbers.length) return null;
  const limits = limitsFor(account);
  return (
    <section className="card watch">
      <h2><Icon name="watch" />{t('Nga ora')}</h2>
      <div className="watch__numbers">{numbers.map(([value, what]) => <p key={what}><b>{value}</b> <span>{what}</span></p>)}</div>
      {watch.heart && average !== null && <><HeartChart heart={watch.heart} limits={limits} />
      {limits
        ? <><ZoneRows heart={watch.heart} limits={limits} /><p className="muted">{t('Kufijtë janë përafërsisht, sipas moshës. Nëse merr ilaçe për zemrën, mos u mbështet te ata.')}</p></>
        : <p className="muted">{t('Për ty nuk i ndajmë rrahjet në të lehta e të forta, sepse kufijtë sipas moshës mund të mos vlejnë. Shiko si ndihesh dhe a mund të flasësh.')}</p>}</>}
    </section>
  );
}
