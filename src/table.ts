import { formatIst } from './times.ts'
import type { RouteResult } from './routes-api.ts'

export type Group = { name: string; distanceKm: number; toll: string; minutesByTime: Map<number, number> }
export type Run = { time: Date; routes: RouteResult[] }

const UNNAMED = 'Route '

// Google can give two different alternatives the same road name, so distance must match too.
const sameRoad = (group: Group, route: RouteResult): boolean =>
  Math.abs(group.distanceKm - route.distanceKm) / group.distanceKm <= 0.03 &&
  (route.name.startsWith(UNNAMED) || group.name === route.name)

export function groupRoutes(runs: Run[]): Group[] {
  const groups: Group[] = []
  for (const { time, routes } of runs) {
    for (const route of routes) {
      let group = groups.find((g) => !g.minutesByTime.has(time.getTime()) && sameRoad(g, route))
      if (!group) {
        group = { name: route.name, distanceKm: route.distanceKm, toll: route.toll, minutesByTime: new Map() }
        groups.push(group)
      }
      group.minutesByTime.set(time.getTime(), route.minutes)
    }
  }
  return groups
}

const hm = (minutes: number): string => `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`

export function formatTable(groups: Group[], times: Date[]): string {
  const rows = [
    ['Route', 'km', 'Toll', ...times.map(formatIst)],
    ...groups.map((g) => [
      g.name,
      String(g.distanceKm),
      g.toll,
      ...times.map((t) => {
        const m = g.minutesByTime.get(t.getTime())
        return m === undefined ? '—' : hm(m)
      }),
    ]),
  ]
  const widths = rows[0].map((_, col) => Math.max(...rows.map((r) => r[col].length)))
  return rows.map((r) => r.map((cell, col) => cell.padEnd(widths[col])).join('  ').trimEnd()).join('\n')
}

export function summary(groups: Group[], times: Date[]): string {
  const cells = groups.flatMap((group) =>
    times.filter((t) => group.minutesByTime.has(t.getTime())).map((t) => ({ group, t, m: group.minutesByTime.get(t.getTime()) as number })),
  )
  const best = cells.reduce((a, b) => (b.m < a.m ? b : a))
  const onRoad = cells.filter((c) => c.group === best.group)
  const slowest = onRoad.reduce((a, b) => (b.m > a.m ? b : a))
  const name = best.group.name
  return [
    `Best: leave ${formatIst(best.t)} via ${name}, ${hm(best.m)}`,
    `On ${name}: fastest ${formatIst(best.t)} (${hm(best.m)}), slowest ${formatIst(slowest.t)} (${hm(slowest.m)}), difference ${hm(slowest.m - best.m)}`,
  ].join('\n')
}
