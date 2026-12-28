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
  // The bars of the phone lie on the dark color of our own menu, so their signs are white.
  plugins: { SystemBars: { style: 'DARK' } },
};

export default config;
