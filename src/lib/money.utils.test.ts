import fc from "fast-check"
import { describe, expect, it } from "vitest"
import { roundHalfUp } from "@/lib/money.utils"

describe("roundHalfUp", () => {
  it("rounds half-up at the third decimal", () => {
    expect(roundHalfUp(1.005)).toBe(1.01)
    expect(roundHalfUp(2.675)).toBe(2.68)
    expect(roundHalfUp(0.004)).toBe(0)
  })

  it("is idempotent", () => {
    fc.assert(
      fc.property(fc.double({ min: -1e6, max: 1e6, noNaN: true }), (value) => {
        const once = roundHalfUp(value)
        expect(roundHalfUp(once)).toBe(once)
      })
    )
  })

  it("stays within half a cent of the input", () => {
    fc.assert(
      fc.property(fc.double({ min: -1e6, max: 1e6, noNaN: true }), (value) => {
        expect(Math.abs(roundHalfUp(value) - value)).toBeLessThanOrEqual(0.0050001)
      })
    )
  })

  it("is symmetric around zero", () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1e6, noNaN: true }), (value) => {
        expect(roundHalfUp(-value)).toBe(-roundHalfUp(value) || 0)
      })
    )
  })
})
