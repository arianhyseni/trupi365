import type { Body, BodyText } from '../lib/body';
import { Choice, sexOptions } from './Choice';
import { Field } from './FormParts';
import { t } from '../i18n';

interface Props {
  sex: Body['sex'] | null;
  text: BodyText;
  onSex: (sex: Body['sex']) => void;
  onText: (text: BodyText) => void;
}

/** Gender, height and weight. */
export function BodyFields({ sex, text, onSex, onText }: Props) {
  return (
    <>
      <Choice label={t('Gjinia')} options={sexOptions} value={sex} onChange={onSex} />
      <div>
        <div className="field-pair">
          <Field label={t('Gjatësia (cm)')} inputMode="decimal" autoComplete="off" maxLength={6} aria-describedby="body-hint" value={text.height} onChange={(e) => onText({ ...text, height: e.target.value })} />
          <Field label={t('Pesha (kg)')} inputMode="decimal" autoComplete="off" maxLength={6} aria-describedby="body-hint" value={text.weight} onChange={(e) => onText({ ...text, weight: e.target.value })} />
        </div>
        <small id="body-hint">{t('Mund t\'i lësh bosh. Ndihmojnë për këshillën e ecjes dhe kardios në programin tënd.')}</small>
      </div>
    </>
  );
}
