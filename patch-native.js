// Pop-Out Android patches. Safe to run more than once. Run after "npx cap sync".
// Does: AdMob app id + ad permission, a dark launch screen (no flash), release signing and version numbers, code shrinking and debug symbols.
const fs = require('fs');
const path = require('path');
const root = __dirname;
const SPLASH = '#150F3D';
// AdMob app id (looks like ca-app-pub-1234567890123456~1234567890). Until the real one is set as the ADMOB_APP_ID secret, Google's test id is used, which only shows test ads.
const ADMOB_APP_ID = process.env.ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713';
if (process.env.REQUIRE_ADMOB_ID && !/^ca-app-pub-\d+~\d+$/.test(ADMOB_APP_ID)) throw new Error('ADMOB_APP_ID is missing or wrong. Add it under Settings, Secrets and variables, Actions.');

const man = path.join(root, 'android/app/src/main/AndroidManifest.xml');
if (fs.existsSync(man)) {
  let x = fs.readFileSync(man, 'utf8');
  ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE', 'com.google.android.gms.permission.AD_ID'].forEach((p) => {
    if (!x.includes(p)) x = x.replace('</manifest>', '    <uses-permission android:name="' + p + '" />\n</manifest>');
  });
  if (!x.includes('xmlns:tools')) x = x.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ');
  if (!x.includes('SCHEDULE_EXACT_ALARM')) x = x.replace('</manifest>', '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />\n</manifest>');
  if (!x.includes('com.google.android.gms.ads.APPLICATION_ID')) x = x.replace('</application>', '    <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="' + ADMOB_APP_ID + '" />\n    </application>');
  x = x.replace('android:allowBackup="true"', 'android:allowBackup="false"');
  fs.writeFileSync(man, x);
  console.log('patched AndroidManifest.xml');
}

// Keep the screen on while the app is open (a stereogram takes a while to focus on, and the screen must not dim mid-look).
// Sets Android's keep-screen-on flag on the main window. It lasts only while Pop-Out is on screen.
const javaDir = path.join(root, 'android/app/src/main/java');
const findMain = (d) => { if (!fs.existsSync(d)) return null; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { const r = findMain(f); if (r) return r; } else if (e.name === 'MainActivity.java') return f; } return null; };
const mainJava = findMain(javaDir);
if (mainJava) {
  let j = fs.readFileSync(mainJava, 'utf8');
  if (!j.includes('FLAG_KEEP_SCREEN_ON')) {
    const re = /public class MainActivity extends BridgeActivity\s*\{\s*\}/;
    if (re.test(j)) {
      j = j.replace(re, `public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}`);
      fs.writeFileSync(mainJava, j);
      console.log('patched MainActivity.java (keep screen on)');
    } else console.warn('WARNING: MainActivity.java has an unexpected shape, so keep-screen-on was NOT applied.');
  }
} else if (fs.existsSync(path.join(root, 'android'))) console.warn('WARNING: MainActivity.java not found, so keep-screen-on was NOT applied.');

// Launch screen: every layer before the web view is the game's dark indigo, so nothing flashes white or black.
const resDir = path.join(root, 'android/app/src/main/res/values');
const stylesFile = path.join(resDir, 'styles.xml');
if (fs.existsSync(stylesFile)) {
  fs.writeFileSync(path.join(resDir, 'colors_popout.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="popoutSplashBackground">' + SPLASH + '</color>\n</resources>\n');
  let st = fs.readFileSync(stylesFile, 'utf8');
  if (!st.includes('popoutSplashBackground')) {
    st = st.replace('parent="Theme.AppCompat.DayNight.NoActionBar"', 'parent="Theme.AppCompat.NoActionBar"');
    st = st.replace('<item name="android:background">@null</item>', '<item name="android:background">@null</item>\n        <item name="android:windowBackground">@color/popoutSplashBackground</item>\n        <item name="android:forceDarkAllowed">false</item>');
    st = st.replace('<item name="android:background">@drawable/splash</item>', '<item name="android:background">@drawable/splash</item>\n        <item name="android:windowBackground">@color/popoutSplashBackground</item>\n        <item name="windowSplashScreenBackground">@color/popoutSplashBackground</item>\n        <item name="android:forceDarkAllowed">false</item>');
    fs.writeFileSync(stylesFile, st);
    const v31 = path.join(root, 'android/app/src/main/res/values-v31');
    fs.mkdirSync(v31, { recursive: true });
    fs.writeFileSync(path.join(v31, 'styles.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="android:windowBackground">@color/popoutSplashBackground</item>
        <item name="android:windowSplashScreenBackground">@color/popoutSplashBackground</item>
        <item name="windowSplashScreenBackground">@color/popoutSplashBackground</item>
        <item name="android:forceDarkAllowed">false</item>
    </style>
</resources>
`);
    console.log('patched styles.xml (dark launch background)');
  }
}

// Release signing and version numbers, only when the release workflow sets these environment variables.
const gradle = path.join(root, 'android/app/build.gradle');
if (fs.existsSync(gradle) && (process.env.KEYSTORE_FILE || process.env.VERSION_CODE)) {
  let g = fs.readFileSync(gradle, 'utf8');
  if (process.env.VERSION_CODE) g = g.replace(/versionCode \d+/, 'versionCode ' + parseInt(process.env.VERSION_CODE, 10));
  if (process.env.VERSION_NAME) g = g.replace(/versionName "[^"]*"/, 'versionName "' + process.env.VERSION_NAME.replace(/[^0-9A-Za-z.\-]/g, '') + '"');
  if (process.env.KEYSTORE_FILE && !g.includes('signingConfigs')) {
    g = g.replace('    buildTypes {', `    signingConfigs {
        release {
            storeFile file(System.getenv('KEYSTORE_FILE'))
            storePassword System.getenv('KEYSTORE_PASSWORD')
            keyAlias System.getenv('KEY_ALIAS')
            keyPassword System.getenv('KEY_PASSWORD')
        }
    }
    buildTypes {`);
    g = g.replace("        release {\n            minifyEnabled false", "        release {\n            signingConfig signingConfigs.release\n            minifyEnabled false");
  }
  if (process.env.KEYSTORE_FILE && !g.includes('signingConfig signingConfigs.release')) throw new Error('Signing setup was not applied to build.gradle. The Capacitor template may have changed.');
  fs.writeFileSync(gradle, g);
  console.log('patched build.gradle for release');
}

// Code shrinking (R8) and native debug symbols for the Play release only, so Play's deobfuscation and debug symbol warnings stay clear.
const proguard = path.join(root, 'android/app/proguard-rules.pro');
if (fs.existsSync(gradle) && fs.existsSync(proguard) && process.env.KEYSTORE_FILE) {
  let pr = fs.readFileSync(proguard, 'utf8');
  if (!pr.includes('popout keep rules')) {
    pr += `
# popout keep rules
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,Exceptions,SourceFile,LineNumberTable
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep class com.getcapacitor.community.admob.** { *; }
-keep class com.twinravensdigital.popout.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-keep public class * extends com.getcapacitor.Plugin
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-keepclassmembers class * { @com.getcapacitor.PluginMethod <methods>; @com.getcapacitor.annotation.PermissionCallback <methods>; @com.getcapacitor.annotation.ActivityCallback <methods>; }
-dontwarn com.google.android.gms.**
-dontwarn kotlinx.**
`;
    fs.writeFileSync(proguard, pr);
  }
  let g0 = fs.readFileSync(gradle, 'utf8');
  if (/minifyEnabled false/.test(g0)) { g0 = g0.replace(/minifyEnabled false/, 'minifyEnabled true'); fs.writeFileSync(gradle, g0); console.log('turned on code shrinking for the release build'); }
  g0 = fs.readFileSync(gradle, 'utf8');
  if (!g0.includes('debugSymbolLevel')) { g0 = g0.replace(/(minifyEnabled true)/, "$1\n            ndk { debugSymbolLevel 'SYMBOL_TABLE' }"); fs.writeFileSync(gradle, g0); console.log('added native debug symbols to the release build'); }
}
