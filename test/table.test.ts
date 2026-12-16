import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupRoutes, formatTable, summary } from '../src/table.ts'
import type { RouteResult } from '../src/routes-api.ts'

const at = (hhmm: string): Date => new Date(`2026-12-19T${hhmm}:00+05:30`)
const route = (name: string, distanceKm: number, minutes: number, toll = 'none'): RouteResult => ({ name, distanceKm, minutes, toll })

test('groups the same road across times; missing cells become —', () => {
  const times = [at('05:00'), at('06:00')]
  const groups = groupRoutes([
    { time: times[0], routes: [route('NH53', 341.2, 395, '₹421'), route('NH47', 320, 420)] },
    { time: times[1], routes: [route('NH53', 341.2, 410, '₹421')] },
  ])
  assert.equal(groups.length, 2)
  const table = formatTable(groups, times)
  assert.match(table, /05:00.*06:00/)
  assert.match(table, /NH53.*341\.2.*₹421.*6h35.*6h50/)
  assert.match(table, /NH47.*7h00.*—/)
})

test('unnamed routes group by distance within 3%, not by position label', () => {
  const t = [at('05:00'), at('06:00')]
  const close = groupRoutes([
    { time: t[0], routes: [route('Route 2', 330, 400)] },
    { time: t[1], routes: [route('Route 1', 335, 410)] },
  ])
  assert.equal(close.length, 1)
  const far = groupRoutes([
    { time: t[0], routes: [route('Route 1', 330, 400)] },
    { time: t[1], routes: [route('Route 1', 350, 410)] },
  ])
  assert.equal(far.length, 2)
})

test('two roads with the same name stay separate rows, at one departure and across departures', () => {
  const t = [at('05:00'), at('06:00')]
  const groups = groupRoutes([
    { time: t[0], routes: [route('NH753L', 340, 395, '₹400'), route('NH753L', 372, 380)] },
    { time: t[1], routes: [route('NH753L', 372, 390), route('NH753L', 340, 410, '₹400')] },
  ])
  assert.equal(groups.length, 2)
  const table = formatTable(groups, t)
  assert.match(table, /NH753L\s+340\s+₹400\s+6h35\s+6h50/)
  assert.match(table, /NH753L\s+372\s+none\s+6h20\s+6h30/)
})

test('an unnamed route does not overwrite a named road already filled at that departure', () => {
  const t = [at('05:00')]
  const groups = groupRoutes([{ time: t[0], routes: [route('NH53', 341, 395), route('Route 2', 345, 500)] }])
  assert.equal(groups.length, 2)
  assert.equal(groups[0].minutesByTime.get(t[0].getTime()), 395)
})

test('summary picks fastest cell and spread on that road', () => {
  const times = [at('05:00'), at('06:00'), at('07:00')]
  const groups = groupRoutes([
    { time: times[0], routes: [route('NH53', 341, 395), route('NH47', 320, 430)] },
    { time: times[1], routes: [route('NH53', 341, 410), route('NH47', 320, 400)] },
    { time: times[2], routes: [route('NH53', 341, 470)] },
  ])
  assert.equal(
    summary(groups, times),
    'Best: leave 05:00 via NH53, 6h35\nOn NH53: fastest 05:00 (6h35), slowest 07:00 (7h50), difference 1h15',
  )
})
