import { roundHalfUp } from "@/lib/money.utils"
import type { CashMovement } from "@/types/shift.types"
import type { Transaction } from "@/types/transaction.types"

/** Total amount of cash movements of the given type. */
export function sumCashMovements(movements: CashMovement[], type: "in" | "out"): number {
  return roundHalfUp(
    movements.reduce((sum, m) => (m.type === type ? sum + m.amount : sum), 0)
  )
}

/**
 * Net cash from sales: sum of (cashTendered - changeAmount) over PAID
 * transactions with timestamp at or after openedAt. VOIDED are excluded.
 */
export function computeCashSalesNet(transactions: Transaction[], openedAt: string): number {
  const openedMs = Date.parse(openedAt)
  return roundHalfUp(
    transactions.reduce((sum, tx) => {
      if (tx.status !== "PAID") return sum
      if (Date.parse(tx.timestamp) < openedMs) return sum
      return sum + (tx.cashTendered - tx.changeAmount)
    }, 0)
  )
}

/** openingFloat + cash sales net + cash in - cash out. */
export function computeExpectedCash(
  openingFloat: number,
  movements: CashMovement[],
  transactions: Transaction[],
  openedAt: string
): number {
  return roundHalfUp(
    openingFloat +
      computeCashSalesNet(transactions, openedAt) +
      sumCashMovements(movements, "in") -
      sumCashMovements(movements, "out")
  )
}

/** Variance = countedCash - expectedCash. */
export function computeVariance(expectedCash: number, countedCash: number): number {
  return roundHalfUp(countedCash - expectedCash)
}

const AMOUNT_PATTERN = /^(\d+\.?\d*|\.\d+)$/

function parseNonNegativeAmount(raw: string): number | null {
  const trimmed = raw.trim()
  if (!AMOUNT_PATTERN.test(trimmed)) return null
  const value = roundHalfUp(Number(trimmed))
  return Number.isFinite(value) && value >= 0 ? value : null
}

/** Parses an opening float. Accepts 0 or greater, otherwise null. */
export function validateOpeningFloat(raw: string): number | null {
  return parseNonNegativeAmount(raw)
}

/** Parses a cash in/out amount. Requires a value greater than 0, otherwise null. */
export function validateCashAmount(raw: string): number | null {
  const value = parseNonNegativeAmount(raw)
  return value !== null && value > 0 ? value : null
}
