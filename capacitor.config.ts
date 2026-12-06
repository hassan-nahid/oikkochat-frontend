import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'me.oikko.app',
  appName: 'Oikko.me',
  webDir: 'dist',
  backgroundColor: '#05070a',
  android: {
    backgroundColor: '#05070a',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
