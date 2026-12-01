import fc from "fast-check"
import { describe, expect, it } from "vitest"
import { computeTotals } from "@/store/cart-store"
import type { CartItem, DiscountSpec } from "@/types/pos.types"

const TOLERANCE = 0.0201

const discountArb: fc.Arbitrary<DiscountSpec> = fc.oneof(
  fc.record({
    type: fc.constant<"percent">("percent"),
    value: fc.integer({ min: 0, max: 100 }),
  }),
  fc.record({
    type: fc.constant<"fixed">("fixed"),
    value: fc.integer({ min: 0, max: 5000 }).map((cents) => cents / 100),
  })
)

const itemArb: fc.Arbitrary<CartItem> = fc.record({
  productId: fc.string({ minLength: 1, maxLength: 6 }),
  name: fc.constant("Item"),
  price: fc.integer({ min: 0, max: 50000 }).map((cents) => cents / 100),
  quantity: fc.integer({ min: 1, max: 20 }),
  manualDiscount: fc.option(discountArb, { nil: undefined }),
})

const itemsArb = fc.array(itemArb, { maxLength: 12 })
const presetArb = fc.constantFrom<"fnb" | "retail">("fnb", "retail")
const orderDiscountArb = fc.option(discountArb, { nil: undefined })

describe("computeTotals", () => {
  it("returns zero everywhere for an empty cart", () => {
    const totals = computeTotals([], "fnb")
    expect(Object.values(totals).every((value) => value === 0)).toBe(true)
  })

  it("matches a hand-computed fnb example", () => {
    const items: CartItem[] = [
      { productId: "a", name: "A", price: 10, quantity: 2 },
    ]
    const totals = computeTotals(items, "fnb", { type: "percent", value: 10 })
    expect(totals.subtotal).toBe(20)
    expect(totals.orderDiscount).toBe(2)
    expect(totals.discountedNet).toBe(18)
    expect(totals.serviceCharge).toBe(0.9)
    expect(totals.tax).toBe(1.89)
    expect(totals.grandTotal).toBe(20.79)
  })

  it("never produces a negative amount", () => {
    fc.assert(
      fc.property(itemsArb, presetArb, orderDiscountArb, (items, preset, discount) => {
        const totals = computeTotals(items, preset, discount)
        for (const value of Object.values(totals)) {
          expect(value).toBeGreaterThanOrEqual(0)
        }
      })
    )
  })

  it("charges no service charge in retail", () => {
    fc.assert(
      fc.property(itemsArb, orderDiscountArb, (items, discount) => {
        expect(computeTotals(items, "retail", discount).serviceCharge).toBe(0)
      })
    )
  })

  it("charges 5% of the discounted net in fnb", () => {
    fc.assert(
      fc.property(itemsArb, orderDiscountArb, (items, discount) => {
        const totals = computeTotals(items, "fnb", discount)
        expect(Math.abs(totals.serviceCharge - totals.discountedNet * 0.05)).toBeLessThanOrEqual(0.0051)
      })
    )
  })

  it("grand total equals discounted net + service charge + tax", () => {
    fc.assert(
      fc.property(itemsArb, presetArb, orderDiscountArb, (items, preset, discount) => {
        const t = computeTotals(items, preset, discount)
        expect(Math.abs(t.grandTotal - (t.discountedNet + t.serviceCharge + t.tax))).toBeLessThanOrEqual(TOLERANCE)
      })
    )
  })

  it("applies discounts before service charge and tax", () => {
    fc.assert(
      fc.property(itemsArb, presetArb, orderDiscountArb, (items, preset, discount) => {
        const t = computeTotals(items, preset, discount)
        expect(t.netSubtotal).toBeLessThanOrEqual(t.subtotal + 0.0051)
        expect(t.discountedNet).toBeLessThanOrEqual(t.netSubtotal + 0.0051)
        const taxBase = t.discountedNet + t.serviceCharge
        expect(Math.abs(t.tax - taxBase * 0.1)).toBeLessThanOrEqual(0.0101)
      })
    )
  })

  it("an order discount never increases the grand total", () => {
    fc.assert(
      fc.property(itemsArb, presetArb, discountArb, (items, preset, discount) => {
        const without = computeTotals(items, preset)
        const withDiscount = computeTotals(items, preset, discount)
        expect(withDiscount.grandTotal).toBeLessThanOrEqual(without.grandTotal + 0.0001)
      })
    )
  })

  it("is independent of item order", () => {
    fc.assert(
      fc.property(itemsArb, presetArb, orderDiscountArb, (items, preset, discount) => {
        const forward = computeTotals(items, preset, discount)
        const backward = computeTotals([...items].reverse(), preset, discount)
        expect(Math.abs(forward.grandTotal - backward.grandTotal)).toBeLessThanOrEqual(0.0101)
      })
    )
  })
})
