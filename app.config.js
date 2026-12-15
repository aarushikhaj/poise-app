// EXPO_BASE_URL lets one codebase deploy to GitHub Pages (/poise-app) or a relative host (claude.ai page).
const baseUrl = process.env.EXPO_BASE_URL ?? '';

module.exports = {
  expo: {
    name: 'Poise',
    slug: 'poise-app',
    scheme: 'poise',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    backgroundColor: '#FAFCFE',
    splash: { image: './assets/icon.png', resizeMode: 'contain', backgroundColor: '#A8C8E8' },
    ios: { supportsTablet: false, bundleIdentifier: 'com.poise.app' },
    android: {
      package: 'com.poise.app',
      adaptiveIcon: { backgroundColor: '#A8C8E8', foregroundImage: './assets/icon.png' },
    },
    web: { output: 'single', favicon: './assets/favicon.png', name: 'Poise', themeColor: '#A8C8E8' },
    // One web bundle: the app is small, and a claude.ai page can't load per-route chunks by URL.
    plugins: [['expo-router', { asyncRoutes: { web: false, default: false } }], 'expo-font'],
    experiments: { typedRoutes: false, baseUrl },
  },
};
