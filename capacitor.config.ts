import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dylanriffle.perse.agent',
  appName: 'Perse',
  webDir: 'www',
  // Same origins as the Cordova builds, so saved favorites survive the upgrade.
  server: {
    iosScheme: 'ionic',
    androidScheme: 'http',
  },
  ios: {
    scrollEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 3000,
      launchFadeOutDuration: 300,
    },
  },
};

export default config;
