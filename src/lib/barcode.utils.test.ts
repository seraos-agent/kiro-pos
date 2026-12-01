import fc from "fast-check"
import { describe, expect, it } from "vitest"
import { SEED_CATALOG } from "@/lib/seed-catalog"
import { demoBarcode, ean13CheckDigit, findProductByBarcode, isValidEan13 } from "@/lib/barcode.utils"

describe("barcode utils", () => {
  it("matches a known EAN-13 check digit", () => {
    expect(ean13CheckDigit("400638133393")).toBe(1)
    expect(isValidEan13("4006381333931")).toBe(true)
    expect(isValidEan13("4006381333932")).toBe(false)
  })

  it("every generated demo barcode is a valid EAN-13", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 999999999 }), (n) => {
        expect(isValidEan13(demoBarcode(n))).toBe(true)
      })
    )
  })

  it("a single wrong digit always breaks the check digit", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 999999 }),
        fc.integer({ min: 0, max: 12 }),
        fc.integer({ min: 1, max: 9 }),
        (n, position, delta) => {
          const code = demoBarcode(n)
          const digits = code.split("")
          digits[position] = String((Number(digits[position]) + delta) % 10)
          expect(isValidEan13(digits.join(""))).toBe(false)
        }
      )
    )
  })

  it("gives every retail seed product a unique, valid barcode and no café product has one", () => {
    const retail = SEED_CATALOG.filter((p) => p.preset === "retail")
    const codes = retail.map((p) => p.barcode ?? "")
    expect(retail.length).toBeGreaterThan(0)
    expect(codes.every(isValidEan13)).toBe(true)
    expect(new Set(codes).size).toBe(codes.length)
    expect(SEED_CATALOG.filter((p) => p.preset === "fnb").every((p) => p.barcode === undefined)).toBe(true)
  })

  it("finds a product by its barcode, only inside its own preset", () => {
    for (const product of SEED_CATALOG.filter((p) => p.preset === "retail")) {
      expect(findProductByBarcode(SEED_CATALOG, "retail", product.barcode ?? "")?.id).toBe(product.id)
      expect(findProductByBarcode(SEED_CATALOG, "fnb", product.barcode ?? "")).toBeUndefined()
    }
    expect(findProductByBarcode(SEED_CATALOG, "retail", "   ")).toBeUndefined()
    expect(findProductByBarcode(SEED_CATALOG, "retail", "0000000000000")).toBeUndefined()
  })
})
