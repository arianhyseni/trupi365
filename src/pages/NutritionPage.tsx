import { useState } from 'react';
import { goals, labelOf } from '../account/options';
import { useAccount } from '../account/useAccount';
import { Choice } from '../components/Choice';
import { FormError, FormPage } from '../components/FormParts';
import { More } from '../components/More';
import { FoodIcon } from '../components/NutritionLine';
import { alcohol, eatLess, eatOften, type FoodGroup } from '../data/foods';
import { todayIso } from '../lib/date';
import { foodAdvice, needsProteinLine, type FoodAdvice } from '../lib/nutrition';
import { useSportColor } from '../lib/useSportColor';
import { t } from '../i18n';

const advice: Record<FoodAdvice, [title: string, text: string]> = {
  fitness: [t('Mbushe pjatën me perime'), t('Gjysma e pjatës perime dhe fruta, një e katërta proteina, një e katërta drithëra të plota.')],
  weight: [t('Nis nga pijet dhe ëmbëlsirat'), t('Zëvendësoji pijet me sheqer me ujë. Bjer në peshë ngadalë, jo më shumë se 0,5 deri 1 kg në javë, dhe mos i kapërce vaktet.')],
  strength: [t('Ha proteina në çdo vakt kryesor'), t('Një pjesë sa pëllëmba jote: mish pule, peshk, vezë, gjizë ose fasule. Mos u stërvit pa ngrënë.')],
  muscle: [t('Ha proteina në çdo vakt kryesor'), t('Një pjesë sa pëllëmba jote: mish pule, peshk, vezë, gjizë ose fasule. Ndaji në 3 deri 4 vakte gjatë ditës.')],
  swim: [t('Ha para se të notosh gjatë'), t('Ha 1 deri 4 orë para notit të gjatë. Pi ujë edhe kur stërvitesh në pishinë, sepse djersit pa e vënë re.')],
  pregnancy: [t('Tani nuk është koha për dietë'), t('Ha mirë e larmishëm dhe ndiq këshillat e mjekut. Mos ha mish të papjekur mirë, mëlçi, vezë të gjalla dhe djathë nga qumësht i papasterizuar. Mos pi alkool.')],
  doctor: [t('Këshilla e mjekut vjen e para'), t('Me sëmundje të zemrës, tension të lartë, diabet ose sëmundje të veshkave, disa ushqime të kësaj faqeje mund të mos jenë për ty. Pyet mjekun para se ta ndryshosh ushqimin.')],
  'low-weight': [t('Mos bjer më në peshë pa pyetur mjekun'), t('Për gjatësinë tënde, pesha jote është tashmë e ulët. Ha rregullisht dhe mbushe pjatën si më poshtë.')],
  'after-birth': [t('Ha rregullisht, pa dieta të rrepta'), t('Pi mjaft ujë. Nëse ushqen me gji, mos merr më shumë se 200 mg kafeinë në ditë, rreth 2 filxhanë kafe të tretshme.')],
};

/** Says what the advice comes from, when it is not the goal. */
const because: Partial<Record<FoodAdvice, string>> = { pregnancy: t('Gjatë shtatzënisë'), doctor: t('Përgjigjet e tua për shëndetin'), 'after-birth': t('Pas lindjes') };

const drinks = { f: t('Rreth 1,6 litra në ditë.'), m: t('Rreth 2 litra në ditë.') };

export function NutritionPage() {
  const { account, error } = useAccount();
  const [list, setList] = useState<'often' | 'less'>('often');
  useSportColor(account?.profile?.sport);
  if (error) return <FormPage title={t('Ushqimi')}><FormError message={error} /></FormPage>;
  if (!account) return <p className="page-status" role="status">{t('Po hapet…')}</p>;

  const { profile, health } = account;
  const id = foodAdvice(profile, health);
  const [title, text] = advice[id];
  const wine = { ...alcohol, examples: id === 'pregnancy' ? t('Asnjë pikë gjatë shtatzënisë') : t('Sa më pak, aq më mirë') };
  return (
    <section className="food gutter">
      <title>{t('Ushqimi, Trupi365')}</title>
      <div className="container">
        <h1 className="title">{t('Ushqimi')}</h1>
        <div className="food__grid">
          <div className="food__side">
            <div className="tip">
              <small>{because[id] ?? (profile ? t('Qëllimi yt: {goal}', { goal: labelOf(goals, profile.goal) }) : t('Për çdo ditë'))}</small>
              <h2>{title}</h2>
              <p>{text}</p>
              {needsProteinLine(id, profile, todayIso()) && <p>{t('Pas moshës 65 vjeç, ha proteina në çdo vakt kryesor: mish pule, peshk, vezë, gjizë ose fasule.')}</p>}
              {!health && <p>{profile?.sex === 'm' ? t('Nëse ke ndonjë sëmundje, pyet mjekun më parë.') : t('Nëse je shtatzënë ose ke ndonjë sëmundje, pyet mjekun më parë.')}</p>}
            </div>
            <Plate />
            <div className="folds">
              <More title={t('Para dhe pas stërvitjes')}>
                <ul className="dots">
                  <li>{t('Vakt i madh: 3 deri 4 orë para.')}</li>
                  <li>{t('Diçka e vogël, si banane ose kos: 1 deri 3 orë para.')}</li>
                  <li>{t('Pas stërvitjes: një vakt me proteina dhe drithëra brenda 2 orëve.')}</li>
                </ul>
              </More>
              <More title={t('Sa të pish')}>
                <ul className="dots">
                  <li>{profile ? drinks[profile.sex] : t('Rreth 1,6 litra në ditë për gratë dhe 2 litra për burrat.')} {t('Uji është zgjedhja më e mirë.')}</li>
                  <li>{t('Më shumë kur bën vapë, kur stërvitesh, gjatë shtatzënisë dhe kur ushqen me gji.')}</li>
                  <li>{t('Nëse mjeku të ka caktuar një sasi tjetër, ndiq mjekun.')}</li>
                </ul>
              </More>
              <More title={t('Kur të flasësh me mjekun')}>
                <ul className="dots">
                  <li>{t('Je shtatzënë ose ke një sëmundje: pyet para se ta ndryshosh ushqimin.')}</li>
                  <li>{t('Ke alergji ose një ushqim të bën keq: mos e ha, edhe nëse është në këtë faqe.')}</li>
                  <li>{t('Mendimet për ushqimin ose peshën të rëndojnë çdo ditë.')}</li>
                </ul>
              </More>
            </div>
          </div>
          <div className="food__lists">
            {/* A phone shows one list at a time, a laptop shows both. */}
            <div className="food__switch"><Choice label={t('Ushqimet')} hideLabel options={[{ value: 'often', label: t('Ha shpesh') }, { value: 'less', label: t('Ha më rrallë') }]} value={list} onChange={setList} /></div>
            <Foods title={t('Ha shpesh')} groups={eatOften} off={list !== 'often'} />
            <Foods title={t('Ha më rrallë')} groups={[...eatLess, wine]} off={list !== 'less'} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Foods({ title, groups, off }: { title: string; groups: FoodGroup[]; off: boolean }) {
  return (
    <div className={`card food__list${off ? ' is-off' : ''}`}>
      <h2>{title}</h2>
      <ul>
        {groups.map(({ icon, name, examples, hint }) => (
          <li key={name}><FoodIcon lines={icon} /><h3>{name}</h3><p>{examples}</p>{hint && <p className="food__hint">{hint}</p>}</li>
        ))}
      </ul>
    </div>
  );
}

const plate = [
  { share: t('Gjysma'), food: t('perime dhe fruta'), shape: 'M64 12a54 54 0 0 0 0 108Z' },
  { share: t('Një e katërta'), food: t('proteina: peshk, pulë, fasule'), shape: 'M68 12a54 54 0 0 1 52 52H68Z' },
  { share: t('Një e katërta'), food: t('drithëra të plota ose patate'), shape: 'M68 120a54 54 0 0 0 52-52H68Z' },
];

const Plate = () => (
  <div className="card food__plate">
    <h2>{t('Pjata jote')}</h2>
    <svg viewBox="0 0 132 132" aria-hidden="true">
      <circle cx="66" cy="66" r="64" fill="none" stroke="var(--edge)" strokeWidth="2" />
      {plate.map(({ food, shape }, i) => <path key={food} d={shape} fill={`var(--part-${i + 1})`} />)}
    </svg>
    <ul>{plate.map(({ share, food }, i) => <li key={food}><i style={{ background: `var(--part-${i + 1})` }} /><b>{share}</b><small>{food}</small></li>)}</ul>
  </div>
);
