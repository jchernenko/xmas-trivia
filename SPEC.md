# Project spec

## What it is
A desk display for an old Samsung tablet that shows nearby aircraft as a live, ATC-style radar scope: dark screen, range rings, glowing blips with history trails and data tags. Inspired by TheFlightWall, but a radar picture instead of a flight-info board. Built for Jeff, one screen, always on.

## Type
- [ ] API only  - [ ] Frontend only  - [x] Full-stack (monorepo)  - [ ] Next.js (needs SEO/public pages)

`apps/api` (thin Hono proxy), `apps/web` (Vite + React, one fullscreen page), `packages/shared` (Zod schema for an aircraft and the API response).

## v1 features
1. **Radar scope.** Fullscreen Canvas 2D, centered on a fixed home location. Range rings with distance labels, compass ticks/bearings, optional slow sweep line. Dark green/amber phosphor look, readable from a couple of metres away.
2. **Blips, trails and data tags.** One blip per aircraft, positioned by lat/lon relative to home. A fading trail of the last ~10 positions. A data tag beside each blip, ATC style:
   ```
   ACA123
   350 ↑ 452
   ```
   (callsign; flight level, climb/descent arrow, ground speed). Tags avoid overlapping where practical.
3. **Live updates.** The web app polls the API every ~5 s and animates blips between updates (dead-reckon from heading and speed so motion looks smooth, not jumpy).
4. **API proxy with cache.** `GET /api/aircraft` returns aircraft inside the configured radius, normalized to the shared schema. The API calls the upstream feed at most once per cache window (~5 s) no matter how many clients are open, and keeps serving the last good response (flagged stale) if upstream fails.
5. **Tablet-friendly.** Works as a home-screen/fullscreen web app on the tablet: no scrolling, no UI chrome, screen kept awake (Wake Lock API where supported), handles landscape and portrait. A small corner readout shows aircraft count, range and "last updated" / stale state.

## Out of scope for v1
- Database, persistence, history beyond the in-memory trail.
- Auth or user accounts (the display is read-only; the API only exposes public ADS-B data).
- Settings UI. Location, radius and range are env vars.
- Tap-to-select aircraft details, airport/airspace/runway overlays, map tiles, sound.
- Multiple locations or multiple users.

## Data
No database for v1. Shared shape (`packages/shared`), roughly:

- `Aircraft`: `hex` (ICAO 24-bit id), `callsign?`, `lat`, `lon`, `altitudeFt?` (null on ground), `groundSpeedKt?`, `trackDeg?`, `verticalRateFpm?`, `squawk?`, `type?`, `seenAt` (ISO time of the position)
- `AircraftResponse`: `{ center: { lat, lon }, radiusNm, fetchedAt, stale: boolean, aircraft: Aircraft[] }`, wrapped in the usual `{ success, data }` envelope.

Trails live only in the browser, keyed by `hex`.

## Auth
None.

## Config (API env vars, Zod-validated at startup)
- `PORT` (Railway sets it)
- `HOME_LAT`, `HOME_LON`, `RADIUS_NM`
- `FEED_URL` and `FEED_API_KEY` (if the chosen source needs one)
- `CACHE_TTL_MS` (default 5000)

## Open questions for Jeff
> These block the API work. Defaults in brackets are what Claude will assume if there's no answer.

- [ ] **Location.** What lat/lon should the scope be centered on? It only needs to be roughly right (a nearby intersection is fine), and it goes in env vars, not the repo. [none, must be provided]
- [ ] **Radius / range.** How far out should the scope show? A typical desk view near an airport is 20–40 nm; farther shows more traffic but smaller blips. [30 nm, rings every 10 nm]
- [ ] **Data source.** Which feed to proxy:
  - *adsb.lol* or *airplanes.live*: free, no key, community ADS-B, simple "aircraft within N nm of a point" endpoints. Rate limits are informal. [default: adsb.lol]
  - *OpenSky Network*: free with an account, OAuth client credentials, bounding-box queries, coarser update rate and daily credit limits.
  - *ADS-B Exchange via RapidAPI*: paid, most complete.
  - *Your own receiver*: an RTL-SDR stick on a Raspberry Pi running readsb/dump1090, exposing `aircraft.json` on the LAN. Best data and no rate limits, but the API would need to reach the Pi (or run on it instead of Railway).
- [ ] **Tablet model / Android version.** Old Samsung tablets can ship old Chrome/WebView. Knowing the model tells us which browser features (Canvas performance, Wake Lock, modern JS) we can rely on. [assume Chrome 90+ and target an ES2019 build]

## Notes
- **Where the stack defaults don't fit:** the web app is one canvas page with no forms, so React Router, React Hook Form and most shadcn/ui components aren't needed for v1. TanStack Query still handles polling and loading/error/stale states. Tailwind is only for the small overlay readout.
- The Hono RPC client (`hc`) is used for the one API call so the response type comes from the API.
- Hosting: API on Railway; the static web build can be served by the same Hono app (simplest, one service) or separately. Default: same service.
- Projection: plain equirectangular around the home point (scale longitude by cos(lat)) is accurate enough at these ranges.
- Respect the upstream feed's terms and rate limits; the cache is what keeps us inside them.
