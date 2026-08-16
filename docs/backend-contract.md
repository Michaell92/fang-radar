# Fang Radar backend contract

The frontend is backend-ready but currently uses browser-side providers. Set `VITE_RADAR_API_BASE_URL` to switch the implemented gateway methods to a server without changing the UI or session controller.

## Implemented gateway endpoints

### `GET /v1/places/search`

Query parameters: `query`, `cityId`, `latitude`, `longitude`.

Returns `PlaceCandidate[]`.

### `POST /v1/radar/scans`

Body:

```json
{
  "center": { "latitude": 50.0755, "longitude": 14.4378 },
  "city": { "id": "featured-prague", "name": "Prague" },
  "radiusMeters": 2500
}
```

Returns `PlaceCandidate[]`.

## Planned persistence and routing endpoints

- `GET /v1/spots?cityId=...` — saved hunter and venue marks.
- `POST /v1/spots` — create a saved mark; accept an idempotency key.
- `PATCH /v1/spots/:id` — update notes or signal strength.
- `DELETE /v1/spots/:id` — remove a saved mark.
- `POST /v1/routes` — return a routed trail with path, distance, duration, and travel mode.

The server should authenticate users outside these resource contracts, return stable UUIDs, preserve `sourceReference` for OSM deduplication, and use ISO 8601 timestamps. The current local-storage repository remains the offline-first cache when synchronization is added.
