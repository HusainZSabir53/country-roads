import { parseArgs } from 'node:util'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { nextSaturday, departureTimes, formatIst } from './src/times.ts'
import { computeRoutes } from './src/routes-api.ts'
import { groupRoutes, formatTable, summary } from './src/table.ts'

const envFile = fileURLToPath(new URL('.env', import.meta.url))
if (existsSync(envFile)) process.loadEnvFile(envFile)

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    date: { type: 'string' },
    from: { type: 'string', default: '05:00' },
    to: { type: 'string', default: '11:00' },
    step: { type: 'string', default: '60' },
  },
})

const [origin, destination] = positionals
if (!origin || !destination) {
  console.error('Usage: node brief.ts "<from place>" "<to place>" [--date YYYY-MM-DD] [--from HH:MM] [--to HH:MM] [--step MIN]')
  process.exit(1)
}

const apiKey = process.env.GOOGLE_MAPS_API_KEY
if (!apiKey) {
  console.error('GOOGLE_MAPS_API_KEY is not set. See README.md for setup.')
  process.exit(1)
}

const now = new Date()
const date = values.date ?? nextSaturday(now)
const { times, skipped } = departureTimes(date, values.from, values.to, Number(values.step), now)
if (!times.length) {
  console.error(`Every departure time on ${date} is already past.`)
  process.exit(1)
}

const runs = []
try {
  for (const time of times) {
    console.error(`Asking Google for ${formatIst(time)}…`)
    runs.push({ time, routes: await computeRoutes({ origin, destination, departure: time, apiKey }) })
  }
} catch (err) {
  console.error(`Google said: ${(err as Error).message}`)
  process.exit(1)
}

const groups = groupRoutes(runs)
console.log(`\n${origin} → ${destination} · ${date} (times in IST)`)
if (skipped.length) console.log(`Skipped (already past): ${skipped.join(', ')}`)
console.log(`\n${formatTable(groups, times)}\n\n${summary(groups, times)}`)
