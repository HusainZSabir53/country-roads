<p align="center">
  <img src="assets/logo.svg" width="160" alt="Country Roads logo: a guitar whose neck is a road and whose headstock is a map pin">
</p>

<h1 align="center">Country Roads</h1>

<p align="center">Know when to leave for a long drive in India.</p>

## The problem

Set a destination in Google Maps and you get two or three routes, each with a
distance, a travel time and a toll. What you don't get is the trade-off:

- One route has a ghat section that crawls in traffic.
- Another is a 6-lane highway that costs ₹400 more in tolls.
- Leave at 5:30 and the first route wins. Leave at 9:00 and it's the second.

The travel time you see is for one departure time only. On a long drive,
leaving an hour earlier or later can change both which route is best and how
long the trip takes. Today you work that out by trying departure times one by
one, or by asking around.

## The idea

A trip brief for long drives you plan ahead (Mumbai → Goa, Burhanpur → Nagpur),
built on decisions rather than descriptions:

- **Best time to leave:** predicted travel time on each route across a whole
  morning, not just one departure.
- **Toll vs time:** "this route costs ₹360 more and saves 35 minutes".
- **Then drive with Google Maps:** open the chosen route there for navigation.

Every number comes from Google Maps Platform data. Nothing is guessed or
written by AI.

## Plan

1. **Departure-time script** (this repo, now): checks whether predicted times
   change enough across a morning to be worth building on.
2. **Hand-made briefs for 10 real trips:** keep going only if several people
   change when or how they leave.
3. **Mobile web app:** route cards, best departure, toll vs time, weather on
   ghat sections, a WhatsApp share link.
4. **Put it in front of real drivers.**

## Phase 1: departure-time script

For a drive, shows Google's predicted driving time on each alternative route at
each departure time, plus distance and toll (FASTag prices).

```
node brief.ts "Burhanpur, Madhya Pradesh" "Nagpur, Maharashtra"
node brief.ts "Mumbai" "Goa" --date 2026-12-27 --from 04:00 --to 10:00 --step 30
```

Defaults: next Saturday, 05:00–11:00, every 60 minutes. Times are IST.
Each departure time is one Google call (7 with the defaults).

Written in TypeScript. Needs Node 22.18 or later, which runs `.ts` files
directly: no build step, and no installs to run it.

## Google key setup (once)

1. Create a project at https://console.cloud.google.com/projectcreate
2. Link a billing account at https://console.cloud.google.com/billing
3. Enable the Routes API: https://console.cloud.google.com/apis/library/routes.googleapis.com
4. Create an API key at https://console.cloud.google.com/apis/credentials and
   restrict it to the Routes API.
5. Cap usage at https://console.cloud.google.com/apis/api/routes.googleapis.com/quotas
   (200 requests per day if a per-day limit is offered).
6. Set a ₹1,000 monthly budget alert at https://console.cloud.google.com/billing/budgets
7. Copy `.env.example` to `.env` and paste the key after `GOOGLE_MAPS_API_KEY=`.
   `.env` is git-ignored.

## Tests and type checks

```
npm test
npm install && npm run typecheck
```

Working on it with a coding agent? Start with [`AGENTS.md`](AGENTS.md).

## License

MIT. See [LICENSE](LICENSE).
