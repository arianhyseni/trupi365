import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.trupi365.app',
  appName: 'Trupi365',
  webDir: 'dist-app',
  backgroundColor: '#090b0f',
  server: {
    // The pages come from inside the app, but under the address of the site. So links in emails and shared links lead to the site.
    hostname: 'trupi365.com',
    androidScheme: 'https',
  },
  plugins: {
    // Until the page says which version it shows (src/lib/phone.ts), the bars of the phone lie on the dark menu, so their signs are white.
    SystemBars: { style: 'DARK' },
    // The sign of our reminders on top of the screen.
    LocalNotifications: { smallIcon: 'ic_reminder', iconColor: '#F2701D' },
    // Only Google is used. This leaves the Facebook SDK, which follows people, out of the app.
    SocialLogin: { providers: { google: true, facebook: false, apple: false, twitter: false } },
  },
};

export default config;
