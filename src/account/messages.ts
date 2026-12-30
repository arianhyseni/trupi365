import { isAuthError } from '@supabase/supabase-js';
import { t } from '../i18n';

const messages: Record<string, string> = {
  invalid_credentials: t('Email-i ose fjalëkalimi nuk është i saktë.'),
  user_banned: t('Kjo llogari është e bllokuar.'),
  email_not_confirmed: t('Konfirmo email-in së pari. Kërko mesazhin tonë edhe te "Spam".'),
  email_address_not_authorized: t('Regjistrimi nuk është hapur ende për këtë adresë. Provo përsëri së shpejti.'),
  email_address_invalid: t('Kjo adresë email-i nuk është e vlefshme.'),
  over_email_send_rate_limit: t('Janë dërguar shumë email-e. Provo përsëri pas një ore.'),
  over_request_rate_limit: t('Shumë përpjekje. Prit pak minuta dhe provo përsëri.'),
  weak_password: t('Zgjidh një fjalëkalim më të fortë, me të paktën 8 shenja.'),
  same_password: t('Fjalëkalimi i ri duhet të jetë ndryshe nga i vjetri.'),
  mfa_verification_failed: t('Kodi nuk është i saktë. Shkruaj kodin që shfaqet tani në aplikacion.'),
  insufficient_aal: t('Dil, hyr përsëri dhe shkruaj kodin nga telefoni.'),
  signup_disabled: t('Regjistrimi nuk është hapur ende.'),
};

export function errorMessage(error: unknown): string {
  const hint = error && typeof error === 'object' && 'hint' in error ? error.hint : undefined;
  if (hint === 'too_many_messages') return t('Mund të dërgosh deri në 5 mesazhe në 24 orë. Provo përsëri më vonë.');
  if (hint === 'messages_stopped') return t('Nuk mund të na dërgosh më mesazhe këtu.');
  const known = isAuthError(error) && error.code ? messages[error.code] : undefined;
  return known ?? t('Diçka shkoi keq. Kontrollo internetin dhe provo përsëri.');
}
