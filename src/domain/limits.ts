const MINUTE_MS = 60_000
const HOUR_MINUTES = 60
const DAY_MINUTES = 24 * HOUR_MINUTES

/** One of Claude's limits, as Claude Code saves it. */
export interface Limit {
  /** Percent. */
  readonly utilization: number | null
  readonly resets_at: string | null
}

/** The moment it starts again, or null when that has passed or was never set. */
export function resetsAt(limit: Limit | null | undefined, now: number): number | null {
  const at = limit?.resets_at ? Date.parse(limit.resets_at) : NaN
  return at > now ? at : null
}

/** How much is used, in whole percents. After the reset the saved number no longer counts. */
export function used(limit: Limit, now: number): number {
  const isOver = !!limit.resets_at && !resetsAt(limit, now)
  return isOver ? 0 : Math.round(limit.utilization ?? 0)
}

/** Time left in the two largest units that matter, such as `3 d 4 h`. */
export function duration(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / MINUTE_MS))
  const hours = Math.floor(minutes / HOUR_MINUTES)
  if (minutes >= DAY_MINUTES) return `${Math.floor(minutes / DAY_MINUTES)} d ${hours % 24} h`
  return hours ? `${hours} h ${minutes % HOUR_MINUTES} min` : `${minutes} min`
}

/** How old the numbers are. */
export function age(ms: number): string {
  const minutes = Math.floor(ms / MINUTE_MS)
  return minutes < 1 ? 'Updated just now' : `Updated ${minutes} min ago`
}
