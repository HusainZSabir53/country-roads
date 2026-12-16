import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeRoutes, type FetchFn } from '../src/routes-api.ts'

type Call = { url: string; init: { method: string; headers: Record<string, string>; body: string } }

const fakeFetch = (body: unknown, ok = true) => {
  const calls: Call[] = []
  const fn: FetchFn = async (url, init) => {
    calls.push({ url, init: init as Call['init'] })
    return { ok, json: async () => body }
  }
  return { fn, calls }
}

const departure = new Date('2026-12-19T06:00:00+05:30')
const args = (fetchFn: FetchFn) => ({ origin: 'Burhanpur', destination: 'Nagpur', departure, apiKey: 'KEY', fetchFn })

test('maps routes and sends the right request', async () => {
  const { fn, calls } = fakeFetch({
    routes: [
      {
        description: 'NH53',
        distanceMeters: 341234,
        duration: '23700s',
        travelAdvisory: {
          tollInfo: {
            estimatedPrice: [
              { currencyCode: 'INR', units: '400', nanos: 500000000 },
              { currencyCode: 'INR', units: '20' },
            ],
          },
        },
      },
      { distanceMeters: 330000, duration: '25790s' },
    ],
  })

  const routes = await computeRoutes(args(fn))

  assert.deepEqual(routes, [
    { name: 'NH53', distanceKm: 341.2, minutes: 395, toll: '₹421' },
    { name: 'Route 2', distanceKm: 330, minutes: 430, toll: 'none' },
  ])
  assert.equal(calls[0].url, 'https://routes.googleapis.com/directions/v2:computeRoutes')
  assert.equal(calls[0].init.method, 'POST')
  assert.equal(calls[0].init.headers['X-Goog-Api-Key'], 'KEY')
  assert.equal(
    calls[0].init.headers['X-Goog-FieldMask'],
    'routes.description,routes.distanceMeters,routes.duration,routes.travelAdvisory.tollInfo',
  )
  const body = JSON.parse(calls[0].init.body)
  assert.equal(body.departureTime, '2026-12-19T00:30:00.000Z')
  assert.equal(body.computeAlternativeRoutes, true)
  assert.deepEqual(body.origin, { address: 'Burhanpur' })
  assert.deepEqual(body.destination, { address: 'Nagpur' })
  assert.deepEqual(body.extraComputations, ['TOLLS'])
  assert.deepEqual(body.routeModifiers, { tollPasses: ['IN_FASTAG'] })
  assert.equal(body.routingPreference, 'TRAFFIC_AWARE_OPTIMAL')
})

test('tollInfo without a price', async () => {
  const { fn } = fakeFetch({
    routes: [{ description: 'NH47', distanceMeters: 1000, duration: '60s', travelAdvisory: { tollInfo: {} } }],
  })
  const [route] = await computeRoutes(args(fn))
  assert.equal(route.toll, 'yes (price unknown)')
})

test('Google error message is thrown', async () => {
  const { fn } = fakeFetch({ error: { message: 'API key not valid.' } }, false)
  await assert.rejects(computeRoutes(args(fn)), { message: 'API key not valid.' })
})

test('no routes found gives a clear error', async () => {
  const { fn } = fakeFetch({})
  await assert.rejects(computeRoutes(args(fn)), { message: 'Google found no driving route between these places.' })
})
