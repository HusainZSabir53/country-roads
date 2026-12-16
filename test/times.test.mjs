import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextSaturday, departureTimes, formatIst } from '../src/times.mjs'

test('nextSaturday from a Wednesday', () =>
  assert.equal(nextSaturday(new Date('2026-12-16T10:00:00+05:30')), '2026-12-19'))

test('nextSaturday from a Saturday goes a week ahead', () =>
  assert.equal(nextSaturday(new Date('2026-12-19T10:00:00+05:30')), '2026-12-26'))

test('nextSaturday uses the IST date, not UTC', () =>
  // 2026-12-18 20:00 UTC is already Saturday 01:30 in IST
  assert.equal(nextSaturday(new Date('2026-12-18T20:00:00Z')), '2026-12-26'))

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
