import { lang } from '../i18n';
import { supabase } from './supabase';

// Public by design: Google only accepts this ID from the addresses listed in its console.
export const googleClientId: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '845516021801-eiu1p8ll51vqe4g691dbp1b8q3k4c5qb.apps.googleusercontent.com';

interface GoogleId {
  initialize(config: { client_id: string; nonce: string; callback: (response: { credential: string }) => void }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

type OnToken = (signIn: () => Promise<void>) => void;

let ready: Promise<GoogleId> | null = null;
let onToken: OnToken | null = null;

/** Draws Google's own button. `handler` gets the sign-in to run once the member has chosen an account. */
export async function drawGoogleButton(parent: HTMLElement, text: 'signin_with' | 'signup_with', handler: OnToken) {
  onToken = handler;
  ready ??= start().catch((error) => {
    ready = null;
    throw error;
  });
  const google = await ready;
  parent.replaceChildren();
  google.renderButton(parent, {
    type: 'standard', theme: 'outline', size: 'large', shape: 'pill', logo_alignment: 'center',
    text, locale: lang, width: Math.min(parent.offsetWidth, 400),
  });
}

/** Google allows one setup per page load, so both pages share it. */
async function start(): Promise<GoogleId> {
  await loadScript('https://accounts.google.com/gsi/client');
  const google = window.google!.accounts.id;
  // Google signs the hashed value into its answer and Supabase compares it, so a stolen answer can't be reused.
  const nonce = crypto.randomUUID();
  google.initialize({
    client_id: googleClientId,
    nonce: await sha256(nonce),
    callback: ({ credential }) => onToken?.(async () => {
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: credential, nonce });
      if (error) throw error;
    }),
  });
  return google;
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); reject(new Error(`Could not load ${src}`)); };
    document.head.append(script);
  });
}

async function sha256(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}
