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

## Shared leaderboard (optional, Supabase)
All-time, weekly and daily-streak boards that every player shares. Until you fill in the two values below, the Leaderboard button stays hidden and the game works as before.
1. Make a free project at supabase.com (Settings can stay on defaults).
2. SQL Editor > New query > paste all of `supabase-setup.sql` > Run. This creates the table and two functions, and locks the table so the game can only use those functions.
3. Copy the Project URL (Project Settings > Data API) and the publishable key `sb_publishable_...` (Project Settings > API Keys). Never use the secret or `service_role` key.
4. In `index.html`, fill in `const LB = { url: '...', key: '...' }`. The publishable key is meant to be public, so it is fine to commit.
5. Rebuild the app.

Notes
- Players pick a 3 to 14 character name the first time they finish a run. The server rejects names with basic blocked words and caps any score above what is possible (35 points per round).
- Scores are sent from the app, so a determined cheater can still fake one. To remove a name: SQL Editor > `delete from public.scores where name = 'TheirName';`
- Your privacy policy needs a line saying the game stores a random player ID, the chosen nickname and scores on a server, and Play Console's Data safety form should list it (user IDs and other user-generated content).
- The weekly board resets every Monday 00:00 UTC (Sunday evening in Ohio).
