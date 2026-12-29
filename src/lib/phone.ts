import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { forgetCopies } from '../account/offline';
import { supabase } from '../account/supabase';
import { lookQuietly } from '../account/watch';
import { lang } from '../i18n';
import { addressIn, fromEnglish } from '../i18n/address';
import { clearReminders, onReminderTap } from './phoneReminders';
import { readTheme } from './theme';

// What the phone app does differently from the website. Only that build loads this file.

/** Our own, in android/app/src/main/java/com/trupi365/app. */
const BarColor = registerPlugin<{ set(options: { color: string }): Promise<void> }>('BarColor');

/** On these pages the back button leaves the app: before "Java ime" lie only the pages of the sign-in. */
const homes = ['/', '/java-ime'];

export function startPhone() {
  void App.addListener('backButton', ({ canGoBack }) => goBack(canGoBack));
  document.addEventListener('click', openBeside);
  colorBars();
  window.addEventListener('trupi365:theme', colorBars);
  void onReminderTap(openWeek);
  void App.addListener('resume', async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) void lookQuietly(data.session.user.id);
  });
  supabase.auth.onAuthStateChange((event, session) => {
    // Later, because the sign-in must not wait for a question to the database.
    if (session && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN')) setTimeout(() => void lookQuietly(session.user.id), 0);
    if (event !== 'SIGNED_OUT') return;
    void forgetCopies();
    void clearReminders();
  });
}

const pageNow = () => {
  const { pathname } = location;
  return /^\/en(\/|$)/.test(pathname) ? fromEnglish({ pathname, search: '', hash: '' }).pathname : pathname;
};

/** From the first page only: someone in the middle of something stays there. */
function openWeek() {
  if (pageNow() === '/') location.replace(addressIn(lang, { ...location, pathname: '/java-ime', search: '', hash: '' }));
}

/** The back button of the phone closes what lies over the page first, then goes back a page. */
function goBack(canGoBack: boolean) {
  const over = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1);
  if (over) return over.close();
  if (document.querySelector('.more[data-open="true"]')) return void document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  if (canGoBack && !homes.includes(pageNow())) history.back();
  else void App.minimizeApp();
}

/** The app has no tabs. A page meant for a new one, such as the terms beside a form, opens over the app, so the form stays filled in. */
function openBeside(event: MouseEvent) {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[target="_blank"]') : null;
  if (!link) return;
  event.preventDefault();
  void Browser.open({ url: link.href });
}

/** Behind the clock and the buttons of the phone goes the color of our own menu. */
function colorBars() {
  const light = readTheme() === 'light';
  void BarColor.set({ color: light ? '#ffffff' : '#090b0f' });
  void SystemBars.setStyle({ style: light ? SystemBarsStyle.Light : SystemBarsStyle.Dark });
}

/** Hands a picture to the phone, which offers to send or save it. */
export async function sharePicture(picture: File) {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(picture);
  });
  const { uri } = await Filesystem.writeFile({ path: picture.name, data, directory: Directory.Cache });
  await Share.share({ files: [uri] }).catch(() => {}); // Closing the share window also ends up here.
}
