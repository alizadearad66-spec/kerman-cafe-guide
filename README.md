# Kerman Cafe Guide

A mobile-friendly web app (PWA) that lists cafes in Kerman, Iran. The app shows photos, locations on a map, ratings, opening hours and directions for each cafe.

## Features

- 25 cafes in Kerman with real photos.
- Interactive map with Leaflet.
- Search, filter and sort the list.
- Detail view for each cafe with address, phone and directions.
- Installable as an app on a phone (PWA) and works offline.

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

## Build

```bash
npm run build
```

The output goes to `dist/`.

## Project structure

- `src/cafes.js` – cafe data (names, addresses, coordinates, ratings, phones).
- `src/main.js` – app logic and UI.
- `src/style.css` – styles.
- `public/photos/` – photos of the cafes.
- `public/sw.js`, `public/manifest.webmanifest` – PWA files.
- `worker.js`, `deploy.json` – static hosting config.

## Android app

The Android app is a small WebView wrapper in `android/`. It bundles the built web app (`dist/`) so the guide works offline.

1. Build the web app: `npm run build`
2. Put a release keystore at `android/keystore/kerman-release.jks` and create `keystore.properties` (see `keystore.properties.example`).
3. From `android/`, run Gradle `assembleRelease bundleRelease`.
4. Outputs: `android/app/build/outputs/apk/release/app-release.apk` (for Bazaar and Myket) and `android/app/build/outputs/bundle/release/app-release.aab` (for Google Play).

Store assets and listing text are in `store/`.

## Photo sources

All photos are real photos of the named cafes. They were collected from public listings on Google Maps, Balad, kerman10 and darkermankojast. The photos belong to their original owners. If you own a photo and want it removed or credited, please open an issue.

## License

MIT – see [LICENSE](LICENSE).
