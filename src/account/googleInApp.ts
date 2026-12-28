import { SocialLogin } from '@capgo/capacitor-social-login';
import { googleClientId } from './google';
import { newNonce } from './nonce';
import { supabase } from './supabase';

// Google refuses its website button inside apps, so there the phone shows its own list of accounts. Only the app loads this file.

let ready: Promise<void> | null = null;

/** Lets the member choose a Google account of the phone and signs in with it. Does nothing when they close the list. */
export async function signInWithPhone() {
  // The answer is meant for the web client, the one Supabase knows. The app itself is registered with Google by its ID and signing key.
  ready ??= SocialLogin.initialize({ google: { webClientId: googleClientId, mode: 'online' } }).catch((error) => {
    ready = null;
    throw error;
  });
  await ready;
  const { nonce, hashed } = await newNonce();
  let token: string | null | undefined;
  try {
    const { result } = await SocialLogin.login({ provider: 'google', options: { nonce: hashed } });
    token = 'idToken' in result ? result.idToken : null;
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'USER_CANCELLED') return;
    throw error;
  }
  if (!token) throw new Error('Google gave no answer to sign in with');
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce });
  if (error) throw error;
}
