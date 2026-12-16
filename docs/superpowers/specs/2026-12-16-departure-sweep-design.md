# Phase 1: departure-time sweep script

## Why

The trip-brief idea only works if Google's predicted travel times change enough
across a morning to change when someone leaves. This script answers that
before any app is built. First test route: Burhanpur → Nagpur.

## What it does

```
node brief.mjs "Burhanpur" "Nagpur" --date 2026-12-20 --from 05:00 --to 11:00 --step 60
```

Prints, for each alternative route Google returns:

- the route's name (main road), distance and toll
- predicted driving time at each departure time in the window
- one "best" line: the fastest departure and route, and how much later starts cost

Times are IST. Defaults: next Saturday, 05:00–11:00, every 60 minutes.

## Rules

- Calls only the Routes API (computeRoutes with alternatives, traffic-aware,
  tolls). Addresses go straight to it; no Places API in this phase.
- Prints results and stores nothing from Google.
- API key read from `GOOGLE_MAPS_API_KEY` in `.env`; `.env` is git-ignored.
- No AI-written text.

## Approaches

- **Node script, no dependencies (picked):** Node 26 has fetch and a test runner
  built in, and phase 3's web app can reuse the code.
- Python: the machine's Python is 3.9 and offers nothing extra.
- Web app straight away: deferred to phase 3, after this script shows the
  numbers are worth it.

## Builder's calls

- Matching a route across departure times: by Google's route description (main
  road name); if missing, by distance within 3%.
- A departure in the past is skipped with a note.

## Non-goals

UI, weather, sharing, Google Maps links, stops, saving results.

## Done when

The table prints for Burhanpur → Nagpur and two more routes, and Husain judges
whether the spread across departure times is big enough to keep going.
