# Pop-Out

A free hidden-3D (stereogram) puzzle game. Single-page game in `index.html`, wrapped for Android with Capacitor. Ads: AdMob rewarded video ("rule out 1 answer", "boost 3D", "extra life") plus an interstitial every 3rd game over.

## First-time setup (GitHub)
Settings > Secrets and variables > Actions > New repository secret:

| Secret | What |
|---|---|
| `ANDROID_KEYSTORE_B64` | upload keystore as base64 text (make a new one for this app) |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | key alias (upload) |
| `ANDROID_KEY_PASSWORD` | key password |
| `ADMOB_APP_ID` | optional while testing. AdMob app id `ca-app-pub-...~...`. Without it Google's test id is used |

## Builds
- **Android test build**: Actions tab > run it > download the APK from the run.
- **Android release bundle (for Google Play)**: Actions tab > run it > download the `.aab`. The version number goes up on every run.

## Before the Play release
1. Create the app in AdMob with two ad units: Rewarded (hints, outline, extra life) and Interstitial (shown every 3rd game over). Put the real ids in `index.html` (`const AD = ...` and `const AD_INT = ...`) and set `testing: false` on both.
2. Set the `ADMOB_APP_ID` secret.
3. Add a privacy policy page (ads collect an advertising id) and fill in Play Console's Data safety and Ads declarations.
4. Package name is `com.twinravensdigital.popout`. It can't be changed after you publish.

Test ads only (`testing: true`) are safe to click while developing. Never click real ads on your own app.
