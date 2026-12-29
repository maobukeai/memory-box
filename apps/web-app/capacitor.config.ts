// Ready for Android / iOS native packaging via Capacitor:
//   npm install -D @capacitor/cli @capacitor/core @capacitor/android
//   npx cap add android && pnpm build:web && npx cap sync android && npx cap open android
const config = {
  appId: 'com.memorybox.organizer',
  appName: '记忆箱',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#F7F4EE',
      showSpinner: false,
    },
  },
};

export default config;
