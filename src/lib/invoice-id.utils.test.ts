import fc from "fast-check"
import { describe, expect, it } from "vitest"
import { formatInvoiceDate, nextInvoiceId } from "@/lib/invoice-id.utils"

const INVOICE_PATTERN = /^INV-\d{8}-\d{3,}$/

const dateArb = fc.date({ min: new Date(2020, 0, 1), max: new Date(2040, 11, 31), noInvalidDate: true })

describe("nextInvoiceId", () => {
  it("starts at 001 when no invoice exists for the day", () => {
    expect(nextInvoiceId(new Date(2026, 11, 1), null)).toBe("INV-20261201-001")
  })

  it("increments the sequence", () => {
    expect(nextInvoiceId(new Date(2026, 11, 1), "INV-20261201-009")).toBe("INV-20261201-010")
    expect(nextInvoiceId(new Date(2026, 11, 1), "INV-20261201-999")).toBe("INV-20261201-1000")
  })

  it("always matches INV-YYYYMMDD-NNN and uses the local date", () => {
    fc.assert(
      fc.property(dateArb, (date) => {
        const id = nextInvoiceId(date, null)
        expect(id).toMatch(INVOICE_PATTERN)
        expect(id.startsWith(`INV-${formatInvoiceDate(date)}-`)).toBe(true)
      })
    )
  })

  it("issues strictly increasing, unique IDs within a day", () => {
    fc.assert(
      fc.property(dateArb, fc.integer({ min: 1, max: 150 }), (date, count) => {
        const ids: string[] = []
        let last: string | null = null
        for (let i = 0; i < count; i += 1) {
          last = nextInvoiceId(date, last)
          ids.push(last)
        }
        expect(new Set(ids).size).toBe(count)
        expect(ids[count - 1].endsWith(String(count).padStart(3, "0"))).toBe(true)
      })
    )
  })
})
