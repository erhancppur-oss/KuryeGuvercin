# Kurye Güvercin / Courier Pigeon

Android game (com.maximasoft.kuryeguvercin): a courier pigeon tosses letters and parcels into the open
windows of an Istanbul street before the shutters slam. Canvas 2D HTML5 game in a WebView, AdMob ads, TR/EN.

- `src/` game sources → `python tools/build.py` → `dist/index.html` (play in a browser) + `app/src/main/assets/index.html`
- `app/` Android wrapper (WebView, AdMob banner/interstitial/rewarded, UMP consent, vibration, back button)
- `docs/` GitHub Pages: privacy policy
- `store/` Play Store art and listing texts

Build: `gradlew bundleRelease` (needs `keystore.properties`, not in git).
