// IST has no daylight saving, so a fixed +05:30 shift is exact.
const IST_OFFSET_MS = 330 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

const toIst = (d: Date): Date => new Date(d.getTime() + IST_OFFSET_MS)

export function nextSaturday(now: Date): string {
  const ist = toIst(now)
  const daysAhead = (6 - ist.getUTCDay() + 7) % 7 || 7
  return new Date(ist.getTime() + daysAhead * DAY_MS).toISOString().slice(0, 10)
}

export function formatIst(d: Date): string {
  return toIst(d).toISOString().slice(11, 16)
}

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

const pad = (n: number): string => String(n).padStart(2, '0')

export function departureTimes(
  date: string,
  from: string,
  to: string,
  stepMin: number,
  now: Date,
): { times: Date[]; skipped: string[] } {
  const times: Date[] = []
  const skipped: string[] = []
  for (let m = toMinutes(from); m <= toMinutes(to); m += stepMin) {
    const hhmm = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
    const time = new Date(`${date}T${hhmm}:00+05:30`)
    if (time <= now) skipped.push(hhmm)
    else times.push(time)
  }
  return { times, skipped }
}
