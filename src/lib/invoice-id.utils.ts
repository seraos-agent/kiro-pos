const INVOICE_PREFIX = "INV"
const SEQUENCE_PAD = 3

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0")
}

/** Formats the local calendar date of `date` as YYYYMMDD. */
export function formatInvoiceDate(date: Date): string {
  return (
    pad(date.getFullYear(), 4) + pad(date.getMonth() + 1, 2) + pad(date.getDate(), 2)
  )
}

/**
 * Returns the next invoice ID `INV-YYYYMMDD-NNN` for the local date of `date`.
 * `lastIdForSameDay` must be the last ID issued on that same local date, or
 * null when none exists (sequence starts at 001).
 */
export function nextInvoiceId(
  date: Date,
  lastIdForSameDay: string | null
): string {
  const day = formatInvoiceDate(date)
  let next = 1
  if (lastIdForSameDay !== null) {
    const match = /^INV-\d{8}-(\d+)$/.exec(lastIdForSameDay)
    if (match) next = parseInt(match[1], 10) + 1
  }
  return `${INVOICE_PREFIX}-${day}-${pad(next, SEQUENCE_PAD)}`
}
