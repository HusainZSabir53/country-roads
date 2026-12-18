# Country Roads

A "when to leave" brief for long drives in India, built on the Google Routes API. Phase 1 of 4: `brief.ts` sweeps departure times and prints each route's predicted time, distance and toll. The README holds the plan; the design and plan for this phase are in `docs/superpowers/`.

## Google Maps Platform terms shape the product

- Every number shown comes from Google's response. Text that summarises or rewrites Maps data (AI-written or otherwise) is out: the terms bar content derived from it, which is why the AI-summary idea was dropped.
- Store nothing from Google. Results print and are gone; each brief is rebuilt live.
- Navigation stays in Google Maps: the brief ends by handing the chosen route to it.

## Each Google call costs money

One departure time is one `computeRoutes` call, billed on the key (the README's setup caps it at 200 a day with a ₹1,000 budget alert). Tests inject `fetchFn` with canned responses and make no calls; keep new tests that way. Run `brief.ts` live only when asked, and say how many calls it will make (departures between `--from` and `--to` at `--step`).

The request in `src/routes-api.ts` carries two settings that look optional and are not:

- `routeModifiers.tollPasses: ['IN_FASTAG']`: without it Google returns cash toll prices, which India charges at 2x FASTag.
- The `X-Goog-FieldMask` lists only the fields the table uses. Google requires a mask, and some fields bill at a higher tier, so add a field only when the output needs it.

## Matching routes across departure times

Google returns alternatives per call with no stable id. `src/table.ts` treats two results as the same road when the description matches and the distance is within 3%, since two alternatives can share a road name. Change that rule with a test that shows the case.

## Code

TypeScript run directly by Node 22.18+ (type stripping): no build step, no runtime dependencies. Use `.ts` import paths and syntax that strips cleanly (no enums or parameter properties); `npm run typecheck` checks it. Times are IST throughout. The key lives in the git-ignored `.env`.
