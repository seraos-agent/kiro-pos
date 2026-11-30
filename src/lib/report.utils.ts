import { roundHalfUp } from "@/lib/money.utils"
import type { PaymentMethod, Transaction } from "@/types/transaction.types"

export interface ReportSummary {
  todaysRevenue: number
  transactionCount: number
  averageOrder: number
  voidedCount: number
}

export type PresetFilter = "all" | "fnb" | "retail"
export type StatusFilter = "all" | "PAID" | "VOIDED"

export const CSV_HEADER = [
  "Invoice ID",
  "Timestamp",
  "Preset",
  "Payment Methods",
  "Total",
  "Status",
] as const

const CSV_METHOD_SEPARATOR = "; "
const CSV_LINE_SEPARATOR = "\n"

function isSameLocalDate(iso: string, now: Date): boolean {
  const date = new Date(iso)
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

export function computeReportSummary(
  transactions: Transaction[],
  now: Date = new Date()
): ReportSummary {
  let paidCount = 0
  let transactionCount = 0
  let voidedCount = 0
  let revenue = 0

  for (const transaction of transactions) {
    if (!isSameLocalDate(transaction.timestamp, now)) continue
    transactionCount += 1
    if (transaction.status === "PAID") {
      paidCount += 1
      revenue += transaction.totals.grandTotal
    } else if (transaction.status === "VOIDED") {
      voidedCount += 1
    }
  }

  const todaysRevenue = roundHalfUp(revenue)
  const averageOrder = paidCount > 0 ? roundHalfUp(todaysRevenue / paidCount) : 0

  return { todaysRevenue, transactionCount, averageOrder, voidedCount }
}

export function filterTransactions(
  transactions: Transaction[],
  presetFilter: PresetFilter,
  statusFilter: StatusFilter
): Transaction[] {
  return transactions.filter(
    (transaction) =>
      (presetFilter === "all" || transaction.preset === presetFilter) &&
      (statusFilter === "all" || transaction.status === statusFilter)
  )
}

export function sortByNewestFirst(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) =>
    a.timestamp < b.timestamp ? 1 : a.timestamp > b.timestamp ? -1 : 0
  )
}

export function distinctPaymentMethods(transaction: Transaction): PaymentMethod[] {
  const seen = new Set<PaymentMethod>()
  for (const part of transaction.paymentParts) seen.add(part.method)
  return Array.from(seen)
}

export function escapeCsvField(field: string): string {
  if (/[",\r\n]/.test(field)) {
    return `"${field.replace(/"/g, '""')}"`
  }
  return field
}

export function transactionsToCsv(transactions: Transaction[]): string {
  const rows = transactions.map((transaction) =>
    [
      transaction.id,
      transaction.timestamp,
      transaction.preset,
      distinctPaymentMethods(transaction).join(CSV_METHOD_SEPARATOR),
      transaction.totals.grandTotal.toFixed(2),
      transaction.status,
    ]
      .map(escapeCsvField)
      .join(",")
  )
  return [CSV_HEADER.map(escapeCsvField).join(","), ...rows].join(CSV_LINE_SEPARATOR)
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
