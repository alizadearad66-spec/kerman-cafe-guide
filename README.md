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

## Photo sources

All photos are real photos of the named cafes. They were collected from public listings on Google Maps, Balad, kerman10 and darkermankojast. The photos belong to their original owners. If you own a photo and want it removed or credited, please open an issue.

## License

MIT – see [LICENSE](LICENSE).
