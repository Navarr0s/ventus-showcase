# Ventus · Public showcase candidate

Ventus is an independent weather-visualization project for Mexico and the Americas, with particular attention to Mazatlán and the Gulf of California. This snapshot contains the actual client-side Ventus code and its synthetic forecast model, configured for a standalone preview.

## Try the preview

Open `site/index.html` in a modern browser. No install, account, API key or service is required. Use the map tools to switch between weather layers, select a point, and move through the timeline. The interface is in Spanish.

To regenerate the page with Node.js (v20 or newer):

```sh
node build-preview.mjs
```

## What this snapshot includes

- `src/app.html`, `src/css/`, `src/js/`: the Ventus client interface, controls, and synthetic weather model.
- `src/config.json`, `src/icon.svg`, `src/land.json`: display configuration, project icon, and coastlines.
- `build-preview.mjs`: dependency-free preview build.
- `site/index.html`: the generated single-page preview.
- `PUBLIC-MANIFEST.sha256`: the package file checksums.

The preview excludes production services and deployment files, project history, account data, and credentials. The preview connects to no data service. Geolocation is disabled. Documentation links for public data providers remain as references and only open if selected.

The coastline data in the Ventus sources is credited to [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/). No third-party fonts, tiles, photos, or videos are bundled. No new software license is granted by this candidate.

**Synthetic data only. Do not use for forecasts, navigation, safety alerts, or operational decisions.**
