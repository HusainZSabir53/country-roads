const ENDPOINT = 'https://routes.googleapis.com/directions/v2:computeRoutes'
const FIELD_MASK = 'routes.description,routes.distanceMeters,routes.duration,routes.travelAdvisory.tollInfo'

export type RouteResult = { name: string; distanceKm: number; minutes: number; toll: string }

type Money = { currencyCode: string; units?: string; nanos?: number }
type TollInfo = { estimatedPrice?: Money[] }
type GoogleRoute = {
  description?: string
  distanceMeters: number
  duration: string
  travelAdvisory?: { tollInfo?: TollInfo }
}
type GoogleResponse = { routes?: GoogleRoute[]; error?: { message?: string } }

export type FetchFn = (url: string, init: RequestInit) => Promise<{ ok: boolean; json(): Promise<unknown> }>

// tollInfo absent = no tolls expected; present without estimatedPrice = tolls, price unknown.
function formatToll(tollInfo: TollInfo | undefined): string {
  if (!tollInfo) return 'none'
  if (!tollInfo.estimatedPrice?.length) return 'yes (price unknown)'
  const rupees = tollInfo.estimatedPrice.reduce((sum, p) => sum + Number(p.units ?? 0) + (p.nanos ?? 0) / 1e9, 0)
  return `₹${Math.round(rupees)}`
}

export async function computeRoutes({
  origin,
  destination,
  departure,
  apiKey,
  fetchFn = fetch,
}: {
  origin: string
  destination: string
  departure: Date
  apiKey: string
  fetchFn?: FetchFn
}): Promise<RouteResult[]> {
  const res = await fetchFn(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': FIELD_MASK },
    body: JSON.stringify({
      origin: { address: origin },
      destination: { address: destination },
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
      computeAlternativeRoutes: true,
      departureTime: departure.toISOString(),
      extraComputations: ['TOLLS'],
      // Without a pass Google returns cash prices, which India charges at 2x FASTag.
      routeModifiers: { tollPasses: ['IN_FASTAG'] },
      regionCode: 'IN',
      languageCode: 'en-IN',
    }),
  })
  const body = (await res.json()) as GoogleResponse
  if (!res.ok) throw new Error(body.error?.message ?? 'Google request failed.')
  if (!body.routes?.length) throw new Error('Google found no driving route between these places.')

  return body.routes.map((r, i) => ({
    name: r.description || `Route ${i + 1}`,
    distanceKm: Math.round(r.distanceMeters / 100) / 10,
    minutes: Math.round(parseInt(r.duration, 10) / 60),
    toll: formatToll(r.travelAdvisory?.tollInfo),
  }))
}
