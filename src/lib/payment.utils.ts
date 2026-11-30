import { roundHalfUp } from "@/lib/money.utils"
import type { PaymentLine } from "@/types/transaction.types"

export const MAX_REFERENCE_CODE_LENGTH = 32

/** Total of all payment line amounts. */
export function sumPaid(lines: PaymentLine[]): number {
  return roundHalfUp(lines.reduce((sum, line) => sum + line.amount, 0))
}

/** Sum of Card and QR Pay line amounts (everything except Cash). */
export function sumNonCash(lines: PaymentLine[]): number {
  return roundHalfUp(
    lines.reduce((sum, line) => (line.method === "Cash" ? sum : sum + line.amount), 0)
  )
}

/** Balance still owed, never negative. */
export function computeRemaining(grandTotal: number, lines: PaymentLine[]): number {
  return roundHalfUp(Math.max(0, grandTotal - sumPaid(lines)))
}

/** Change due when total paid exceeds the grand total, never negative. */
export function computeChange(grandTotal: number, lines: PaymentLine[]): number {
  return roundHalfUp(Math.max(0, sumPaid(lines) - grandTotal))
}

/**
 * Parses a raw amount string. Returns the amount rounded to 2 decimals when it
 * is a positive finite number, otherwise null.
 */
export function validateAmount(raw: string): number | null {
  const trimmed = raw.trim()
  if (!/^(\d+\.?\d*|\.\d+)$/.test(trimmed)) return null
  const value = roundHalfUp(Number(trimmed))
  return Number.isFinite(value) && value > 0 ? value : null
}

/** Limits a reference code to 32 characters. */
export function clampReferenceCode(raw: string): string {
  return raw.slice(0, MAX_REFERENCE_CODE_LENGTH)
}

/**
 * Payment can be confirmed when the total paid covers the grand total and
 * Card + QR Pay amounts do not exceed the grand total.
 */
export function canConfirm(grandTotal: number, lines: PaymentLine[]): boolean {
  return sumPaid(lines) >= grandTotal && sumNonCash(lines) <= grandTotal
}
