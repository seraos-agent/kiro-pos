import { beforeEach, describe, expect, it } from "vitest"
import { SEED_CATALOG } from "@/lib/seed-catalog"
import { useCatalogStore } from "@/store/catalog-store"

const RETAIL_PRODUCTS = SEED_CATALOG.filter((p) => p.preset === "retail")

function visibleIds(): string[] {
  return useCatalogStore.getState().products.map((p) => p.id)
}

describe("catalog search by barcode", () => {
  beforeEach(() => {
    useCatalogStore.getState().syncPreset("retail")
  })

  it("shows the product while its full barcode is typed or pasted", () => {
    for (const product of RETAIL_PRODUCTS) {
      useCatalogStore.getState().setSearch(product.barcode ?? "")
      expect(visibleIds()).toEqual([product.id])
    }
  })

  it("matches a partial barcode and ignores surrounding spaces", () => {
    useCatalogStore.getState().setSearch("  8990000000013  ")
    expect(visibleIds()).toEqual(["ret-001"])
    useCatalogStore.getState().setSearch("899000000001")
    expect(visibleIds()).toContain("ret-001")
  })

  it("still finds products by name and id", () => {
    useCatalogStore.getState().setSearch("sparkling")
    expect(visibleIds()).toEqual(["ret-002"])
    useCatalogStore.getState().setSearch("ret-003")
    expect(visibleIds()).toEqual(["ret-003"])
  })

  it("does not match café products by a retail barcode", () => {
    useCatalogStore.getState().syncPreset("fnb")
    useCatalogStore.getState().setSearch("8990000000013")
    expect(visibleIds()).toEqual([])
  })
})
