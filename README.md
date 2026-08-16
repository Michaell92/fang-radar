# Fang Radar

An atmospheric, single-screen vampire signal map built with Vue 3, TypeScript, Vite, and MapLibre GL JS.

## Run locally

Use Node.js 20 or newer:

```sh
pnpm install
pnpm dev
```

Then open the local address printed by Vite.

## Prototype features

- Global city search powered by Open-Meteo
- Live vector map from OpenFreeMap and OpenStreetMap data
- Explicit place search for clubs, restaurants, bars, and other named venues
- Immediate-proximity rescans focused on techno/electronic clubs, dance and underground venues, plus gothic landmarks
- Searched places can be marked as suspected locations and opened like any other signal
- One-click map focus for the hunter's live location and the selected site
- Animated radar sweep and nocturnal signals for any city
- Clickable field dossiers with signal intelligence
- Location-aware, all-breadcrumb trails with distance and walking-time estimates
- Selected city, manual marks, and saved venue marks persist locally in the browser
- A small data gateway can switch from direct prototype providers to a future backend

Nearby rescans deliberately do not sweep ordinary bars, pubs, cafés, or restaurants. Those places appear only when a hunter searches for them explicitly.

## Future backend

Copy `.env.example` to `.env` and set `VITE_RADAR_API_BASE_URL` when the backend is available. Leaving it empty keeps the direct prototype providers active. The expected endpoints and payloads are described in [the backend contract](docs/backend-contract.md).

The public OpenStreetMap search and proximity services are suitable for lightweight prototype use. A production deployment should proxy or replace them through the configured backend, with caching and appropriate service limits.

All vampire signals are fictional. The prototype does not send or store the hunter's live position.
