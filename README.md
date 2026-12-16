# Country Roads

Know when to leave for a long drive in India.

Phase 1: for a drive, shows Google's predicted driving time on each alternative
route at each departure time, plus distance and toll.

```
node brief.mjs "Burhanpur, Madhya Pradesh" "Nagpur, Maharashtra"
node brief.mjs "Mumbai" "Goa" --date 2026-12-27 --from 04:00 --to 10:00 --step 30
```

Defaults: next Saturday, 05:00–11:00, every 60 minutes. Times are IST.
Each departure time is one Google call (7 with the defaults).

Needs Node 22 or later. No installs.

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

## Tests

```
node --test
```
