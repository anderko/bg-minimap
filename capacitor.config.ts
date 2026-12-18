import type { CapacitorConfig } from '@capacitor/cli';

// The mobile apps are this same web app packaged with Capacitor.
// The web build for them is `npm run build:mobile` (output: dist-mobile).
const config: CapacitorConfig = {
  // Identifies the app in the stores; it cannot be changed after the first release.
  appId: 'com.anderko.bulgaria3d',
  appName: 'Bulgaria 3D',
  webDir: 'dist-mobile',
  backgroundColor: '#0d1a33',
};

export default config;
