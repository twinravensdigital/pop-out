// Native (Android) plugins. Bundled by build-www.js into the store app only; the website version never loads this.
// It registers each plugin and puts it where the game looks for it: window.Capacitor.Plugins.<Name>.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { AdMob } from '@capacitor-community/admob';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';

if (Capacitor.isNativePlatform()) {
  const root = window.Capacitor || Capacitor;
  root.Plugins = Object.assign(root.Plugins || {}, { App, AdMob, SplashScreen, StatusBar });
  (async () => {
    try { await StatusBar.setBackgroundColor({ color: '#150f3d' }); await StatusBar.setStyle({ style: 'DARK' }); } catch (e) {}
    try {
      // Ask for ad consent where the law requires it (EU/UK). Needs a consent message set up in AdMob; if there is none this just skips.
      const info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
    } catch (e) {}
    try { await AdMob.initialize({}); } catch (e) {}
  })();
}
