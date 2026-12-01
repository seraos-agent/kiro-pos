import fc from "fast-check"
import { describe, expect, it } from "vitest"
import { APP_CONFIGS, getAppConfig } from "@/lib/app-registry"
import { SEED_CATALOG } from "@/lib/seed-catalog"
import { computeTotals } from "@/store/cart-store"
import type { BusinessPreset } from "@/store/ui-store"
import type { CartItem } from "@/types/pos.types"

const PRESETS = Object.keys(APP_CONFIGS) as BusinessPreset[]

describe("skeleton contract", () => {
  it("registers each app under its own preset and route", () => {
    for (const preset of PRESETS) {
      expect(getAppConfig(preset).preset).toBe(preset)
    }
    const routes = PRESETS.map((p) => getAppConfig(p).route)
    expect(new Set(routes).size).toBe(PRESETS.length)
  })

  it("ships a seed catalog for every registered app", () => {
    for (const preset of PRESETS) {
      expect(SEED_CATALOG.some((p) => p.preset === preset)).toBe(true)
    }
  })

  it("derives service charge and tax from the app config, not from the preset name", () => {
    const itemArb = fc.record({
      productId: fc.constant("p"),
      name: fc.constant("Item"),
      price: fc.integer({ min: 1, max: 100000 }).map((c) => c / 100),
      quantity: fc.integer({ min: 1, max: 10 }),
    })
    fc.assert(
      fc.property(fc.array(itemArb, { minLength: 1, maxLength: 8 }), (items: CartItem[]) => {
        for (const preset of PRESETS) {
          const { serviceChargeRate, taxRate } = getAppConfig(preset)
          const t = computeTotals(items, preset)
          expect(Math.abs(t.serviceCharge - t.discountedNet * serviceChargeRate)).toBeLessThanOrEqual(0.0051)
          expect(Math.abs(t.tax - (t.discountedNet + t.serviceCharge) * taxRate)).toBeLessThanOrEqual(0.0101)
        }
      })
    )
  })

  it("keeps the two reference apps distinct", () => {
    expect(getAppConfig("fnb").features).toEqual({ tables: true, kitchenTicket: true, barcodeScan: false })
    expect(getAppConfig("retail").features).toEqual({ tables: false, kitchenTicket: false, barcodeScan: true })
  })
})
