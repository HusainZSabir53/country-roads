import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupRoutes, formatTable, summary } from '../src/table.mjs'

const at = (hhmm) => new Date(`2026-12-19T${hhmm}:00+05:30`)
const route = (name, distanceKm, minutes, toll = 'none') => ({ name, distanceKm, minutes, toll })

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
