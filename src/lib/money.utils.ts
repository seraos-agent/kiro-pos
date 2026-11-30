/**
 * Rounds a monetary value to 2 decimals, half-up (half away from zero for
 * negatives). Trims floating-point noise first so 1.005 rounds to 1.01.
 */
export function roundHalfUp(value: number): number {
  if (!Number.isFinite(value)) return value
  const sign = value < 0 ? -1 : 1
  const cents = Number((Math.abs(value) * 100).toPrecision(15))
  const rounded = Math.round(cents) / 100
  return rounded === 0 ? 0 : sign * rounded
}
