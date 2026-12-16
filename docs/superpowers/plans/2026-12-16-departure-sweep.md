# Departure-Time Sweep Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A command that prints predicted driving time for each Google alternative route at each departure time in a window, plus tolls and a best-departure line.

**Architecture:** Three small modules: departure-time maths, a Routes API client that turns Google's response into plain objects, and a table/summary formatter. `brief.mjs` wires them together and is the only part that touches the network or the console.

**Tech Stack:** Node 26, plain ES modules, built-in `fetch` and `node:test`. No dependencies.

**Spec:** `docs/superpowers/specs/2026-12-16-departure-sweep-design.md`

## Global Constraints

- Only the Routes API `computeRoutes` endpoint; addresses passed as `address` waypoints; no Places API.
- Nothing from Google is written to disk; output goes to stdout only.
- API key from `GOOGLE_MAPS_API_KEY`, loaded from `.env` (git-ignored).
- All times shown in IST; departures sent to Google as UTC ISO strings.
- Defaults: next Saturday, `05:00`–`11:00`, step `60` minutes.
- No AI-written text.

## Review Focus

1. A departure time already in the past (e.g. running at 09:30 for today 05:00–11:00): skipped with a printed note, never sent to Google. Test in Task 1.
2. A route Google returns at some departures but not others: its missing cells show `—`, not a crash or a shifted column. Test in Task 3.
3. Toll info absent vs present-without-price: absent prints `none`, present without a price prints `yes (price unknown)`. Test in Task 2.
4. Google error (bad key, Routes API not enabled, address not found): prints Google's own error message and exits 1, no stack trace. Test in Task 2 (client throws with Google's message); Task 4 catches it.
5. Missing `GOOGLE_MAPS_API_KEY`: prints one line pointing to `README.md` setup steps and exits 1. Checked by hand in Task 4.

---

### Task 1: Departure times

**Files:**
- Create: `src/times.mjs`
- Test: `test/times.test.mjs`

**Interfaces:**
- Produces:
  - `nextSaturday(now: Date) -> string` — `YYYY-MM-DD` in IST, the first Saturday strictly after `now`'s IST date.
  - `departureTimes(date: string, from: string, to: string, stepMin: number, now: Date) -> { times: Date[], skipped: string[] }` — every `HH:MM` from `from` to `to` inclusive at `stepMin` steps, built as `new Date(\`${date}T${HH}:${MM}:00+05:30\`)`; times at or before `now` go to `skipped` as `HH:MM` strings.
  - `formatIst(d: Date) -> string` — `HH:MM` in IST.

- [ ] **Step 1: Write the failing tests**

```js
test('nextSaturday from a Wednesday', () =>
  assert.equal(nextSaturday(new Date('2026-12-16T10:00:00+05:30')), '2026-12-19'))
test('nextSaturday from a Saturday goes a week ahead', () =>
  assert.equal(nextSaturday(new Date('2026-12-19T10:00:00+05:30')), '2026-12-26'))
test('departureTimes hourly window, inclusive', () => {
  const { times, skipped } = departureTimes('2026-12-19', '05:00', '08:00', 60, new Date('2026-12-16T00:00:00Z'))
  assert.deepEqual(times.map(formatIst), ['05:00', '06:00', '07:00', '08:00'])
  assert.deepEqual(skipped, [])
})
test('departureTimes skips past times', () => {
  const { times, skipped } = departureTimes('2026-12-19', '05:00', '08:00', 60, new Date('2026-12-19T06:30:00+05:30'))
  assert.deepEqual(times.map(formatIst), ['07:00', '08:00'])
  assert.deepEqual(skipped, ['05:00', '06:00'])
})
test('formatIst converts from UTC', () =>
  assert.equal(formatIst(new Date('2026-12-19T00:30:00Z')), '06:00'))
```

- [ ] **Step 2: Run to verify they fail**

Run: `node --test test/times.test.mjs`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement the three functions in `src/times.mjs`**

Use `Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ... })` for IST formatting and the IST weekday.

- [ ] **Step 4: Run to verify they pass**

Run: `node --test test/times.test.mjs`
Expected: 5 pass.

- [ ] **Step 5: Commit**

```bash
git add src/times.mjs test/times.test.mjs && git commit -m "Departure time window in IST"
```

### Task 2: Routes API client

**Files:**
- Create: `src/routes-api.mjs`
- Test: `test/routes-api.test.mjs`

**Interfaces:**
- Produces:
  - `computeRoutes({ origin: string, destination: string, departure: Date, apiKey: string, fetchFn = fetch }) -> Promise<RouteResult[]>`
  - `RouteResult = { name: string, distanceKm: number, minutes: number, toll: string }` where `toll` is `'none'`, `'yes (price unknown)'` or `'₹420'` (sum of `estimatedPrice` entries, `units` plus `nanos/1e9`, rounded to rupees).
  - On a non-OK response it throws `Error(<Google's error.message>)`.

Request: `POST https://routes.googleapis.com/directions/v2:computeRoutes`, headers `X-Goog-Api-Key` and `X-Goog-FieldMask: routes.description,routes.distanceMeters,routes.duration,routes.travelAdvisory.tollInfo`; body `{ origin: { address }, destination: { address }, travelMode: 'DRIVE', routingPreference: 'TRAFFIC_AWARE_OPTIMAL', computeAlternativeRoutes: true, departureTime: departure.toISOString(), extraComputations: ['TOLLS'], regionCode: 'IN', languageCode: 'en-IN' }`. `duration` arrives as `"12345s"`. `name` is `description`, or `"Route N"` (1-based) when missing.

- [ ] **Step 1: Write the failing tests** (a fake `fetchFn` returns a fixture and records the request)

```js
test('maps routes and sends the right request', async () => { ... })
  // fixture: two routes, one with tollInfo.estimatedPrice [{currencyCode:'INR',units:'400',nanos:500000000},{currencyCode:'INR',units:'20'}],
  // one with no tollInfo and no description
  // assert results deepEqual:
  //   [{ name: 'NH53', distanceKm: 341.2, minutes: 395, toll: '₹421' },
  //    { name: 'Route 2', distanceKm: 330, minutes: 430, toll: 'none' }]
  // assert request body.departureTime === '2026-12-19T00:30:00.000Z', computeAlternativeRoutes true, headers carry key and field mask
test('tollInfo without a price', async () => ...)   // toll === 'yes (price unknown)'
test('Google error message is thrown', async () => ...)
  // fetchFn returns { ok:false, json: () => ({ error: { message: 'API key not valid.' } }) }
  // await assert.rejects(..., { message: 'API key not valid.' })
```

`distanceKm` rounds to one decimal; `minutes` rounds to the nearest minute.

- [ ] **Step 2: Run to verify they fail**

Run: `node --test test/routes-api.test.mjs` — Expected: FAIL, module not found.

- [ ] **Step 3: Implement `computeRoutes` in `src/routes-api.mjs`**

- [ ] **Step 4: Run to verify they pass**

Run: `node --test test/routes-api.test.mjs` — Expected: 3 pass.

- [ ] **Step 5: Commit**

```bash
git add src/routes-api.mjs test/routes-api.test.mjs && git commit -m "Routes API client"
```

### Task 3: Group routes and format the table

**Files:**
- Create: `src/table.mjs`
- Test: `test/table.test.mjs`

**Interfaces:**
- Consumes: `RouteResult` (Task 2), `formatIst` (Task 1).
- Produces:
  - `groupRoutes(runs: { time: Date, routes: RouteResult[] }[]) -> Group[]` where `Group = { name, distanceKm, toll, minutesByTime: Map<number /* time.getTime() */, number> }`. A route joins an existing group when the names match, or, if the name starts with `Route `, when distance is within 3%. First-seen order.
  - `formatTable(groups: Group[], times: Date[]) -> string` — header `Route | km | Toll | <HH:MM>…`, durations as `6h35`, missing cells `—`.
  - `summary(groups: Group[], times: Date[]) -> string` — two lines:
    `Best: leave HH:MM via NAME, XhYY`
    `On NAME: fastest HH:MM (XhYY), slowest HH:MM (XhYY), difference XhYY`

- [ ] **Step 1: Write the failing tests**

```js
test('groups the same road across times; missing cells become —', ...)
  // run 05:00: NH53 395, NH47 420; run 06:00: NH53 410 only
  // groupRoutes → 2 groups; formatTable row for NH47 contains '7h00' then '—'
test('unnamed routes group by distance within 3%', ...)
  // 'Route 2' 330 km and 'Route 1' 335 km → one group; 330 and 350 → two
test('summary picks fastest cell and spread on that road', ...)
  // NH53: 05:00 395, 06:00 410, 07:00 470 → 'Best: leave 05:00 via NH53, 6h35'
  // and 'On NH53: fastest 05:00 (6h35), slowest 07:00 (7h50), difference 1h15'
```

- [ ] **Step 2: Run to verify they fail** — `node --test test/table.test.mjs`, module not found.
- [ ] **Step 3: Implement the three functions in `src/table.mjs`** (pad columns with `padEnd`; no table library)
- [ ] **Step 4: Run to verify they pass** — `node --test test/table.test.mjs`, 3 pass.
- [ ] **Step 5: Commit**

```bash
git add src/table.mjs test/table.test.mjs && git commit -m "Route table and best-departure summary"
```

### Task 4: Command, key setup and live run

**Files:**
- Create: `brief.mjs`, `README.md`, `.env.example`

**Interfaces:**
- Consumes: everything above.

`brief.mjs`: `node --env-file-if-exists=.env brief.mjs <origin> <destination> [--date YYYY-MM-DD] [--from HH:MM] [--to HH:MM] [--step MIN]` using `util.parseArgs`. Calls `computeRoutes` once per departure, one after another. Prints: title line `Origin → Destination · <date>`, a `Skipped (already past): …` line if any, the table, a blank line, the summary. On a missing key, prints `GOOGLE_MAPS_API_KEY is not set. See README.md for setup.` and exits 1. On a thrown error, prints `Google said: <message>` and exits 1.

`README.md`: setup steps for the key (create a Google Cloud project, enable billing, enable **Routes API**, create an API key restricted to Routes API, set a ₹1,000 monthly budget alert, copy `.env.example` to `.env` and paste the key), and the usage line. `.env.example`: `GOOGLE_MAPS_API_KEY=`.

- [ ] **Step 1: Run all tests** — `node --test` → all 11 pass.
- [ ] **Step 2: Check the missing-key path** — `GOOGLE_MAPS_API_KEY= node brief.mjs Burhanpur Nagpur` → the one-line message, exit code 1.
- [ ] **Step 3: Commit**

```bash
git add brief.mjs README.md .env.example && git commit -m "brief command and key setup"
```

- [ ] **Step 4: Live run (needs Husain's key in `.env`)** — `node --env-file-if-exists=.env brief.mjs "Burhanpur, Madhya Pradesh" "Nagpur, Maharashtra"` → a table with at least one route and 7 departure columns. If Google rejects `TRAFFIC_AWARE_OPTIMAL` with alternatives, switch to `TRAFFIC_AWARE`, update the Task 2 test, and commit.
