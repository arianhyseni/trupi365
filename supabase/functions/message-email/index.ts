// Sends an email when a member writes to the team, and when the team answers. The page calls it after the message is saved.
// It needs the secret RESEND_API_KEY. Without it nothing is sent, and the messages work as before.
// The email never holds the message: it only says that one waits, with a button to the site.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type' };
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const env = (name: string) => (Deno.env.get(name) ?? '').trim();
const site = 'https://trupi365.com';

type Lang = 'sq' | 'en';
interface Words { subject: string; text: string; button: string; why: string }

const toMember: Record<Lang, Words> = {
  sq: { subject: 'Ke një përgjigje nga Trupi365', text: 'Të kemi shkruar te "Mesazhet". Hyr në llogari për ta lexuar.', button: 'Lexo përgjigjen', why: 'E more këtë email sepse na ke shkruar në Trupi365.' },
  en: { subject: 'You have an answer from Trupi365', text: 'We wrote to you in "Messages". Sign in to read it.', button: 'Read the answer', why: 'You get this email because you wrote to us on Trupi365.' },
};
const toAdmin: Record<Lang, Words> = {
  sq: { subject: 'Mesazh i ri nga një anëtar', text: 'Një anëtar ka shkruar te "Mesazhet" dhe pret përgjigje.', button: 'Hape mesazhin', why: 'E more këtë email sepse je administrator i Trupi365.' },
  en: { subject: 'New message from a member', text: 'A member wrote in "Messages" and waits for an answer.', button: 'Open the message', why: 'You get this email because you are an administrator of Trupi365.' },
};

const page = (lang: Lang, { subject, text, button, why }: Words, address: string) => `<!doctype html>
<html lang="${lang}">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${subject}</title></head>
  <body style="margin:0;padding:0;background-color:#e9eced;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e9eced;">
      <tr><td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;font-family:Arial,Helvetica,sans-serif;">
          <tr><td style="padding:20px 28px;background-color:#161c1f;color:#ffffff;font-size:24px;font-weight:bold;">Trupi<span style="color:#ff6022;">365</span></td></tr>
          <tr><td style="padding:32px 28px 20px;background-color:#ffffff;">
            <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;color:#12171a;">${subject}</h1>
            <p style="margin:0 0 24px;font-size:17px;line-height:1.5;color:#12171a;">${text}</p>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
              <tr><td bgcolor="#ff6022" style="border-radius:4px;"><a href="${address}" style="display:inline-block;padding:15px 26px;font-size:17px;font-weight:bold;color:#12171a;text-decoration:none;">${button}</a></td></tr>
            </table>
          </td></tr>
          <tr><td style="padding:16px 28px;font-size:13px;line-height:1.5;color:#4c585e;">${why}</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  try {
    const key = env('RESEND_API_KEY');
    if (!key) return answer({ ready: false });
    const { message } = await request.json();
    if (typeof message !== 'string') return answer({ error: 'failed' }, 400);

    const service = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
    const { data: { user } } = await service.auth.getUser((request.headers.get('Authorization') ?? '').replace(/^Bearer /i, ''));
    if (!user) return answer({ error: 'not_allowed' }, 403);

    // The database says who gets it, and only for a message that this person wrote.
    const { data, error } = await service.rpc('message_email', { message, sender: user.id });
    if (error) throw error;
    const to: { email: string; lang: Lang }[] = data?.to ?? [];
    if (to.length === 0) return answer({ ready: true });

    const emails = to.slice(0, 100).map(({ email, lang }) => {
      const words = (data.from_team ? toMember : toAdmin)[lang];
      // The admin panel has one address for both languages.
      const address = data.from_team ? `${site}${lang === 'en' ? '/en' : ''}/mesazhet` : `${site}/admin/mesazhet`;
      return { from: 'Trupi365 <no-reply@trupi365.com>', to: [email], subject: words.subject, html: page(lang, words, address), text: `${words.text}\n\n${address}\n\n${words.why}` };
    });
    let sent = false;
    try {
      const response = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `message/${message}` }, body: JSON.stringify(emails),
      });
      sent = response.ok;
      if (!sent) console.error('Could not send', response.status, await response.text());
    } catch (e) {
      console.error('No answer', e);
    }
    if (!sent) await service.rpc('message_email_failed', { message });
    return answer({ ready: true, sent });
  } catch (e) {
    console.error(e);
    return answer({ error: 'failed' }, 500);
  }
});
