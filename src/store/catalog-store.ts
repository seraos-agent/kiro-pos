import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { Product } from "@/types/pos.types"
import { SEED_CATALOG } from "@/lib/seed-catalog"
// Circular import with cart-store is safe: each store only touches the other inside callbacks.
import { useCartStore } from "@/store/cart-store"

type Preset = "fnb" | "retail"

interface PersistedCatalog {
  stock: Record<string, number>
}

function isStockMap(value: unknown): value is Record<string, number> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function readPersistedStock(persisted: unknown): Record<string, number> {
  if (typeof persisted !== "object" || persisted === null) return {}
  const raw = (persisted as { stock?: unknown }).stock
  return isStockMap(raw) ? raw : {}
}

interface CatalogState {
  allProducts: Product[]
  products: Product[]
  categories: string[]
  search: string
  selectedCategory: string | null
  activePreset: "fnb" | "retail"

  setSearch: (q: string) => void
  setCategory: (cat: string | null) => void
  syncPreset: (preset: "fnb" | "retail") => void
  decrementStock: (productId: string, qty: number) => void
  restoreStock: (productId: string, qty: number) => void
}

function deriveCategories(all: Product[], preset: "fnb" | "retail"): string[] {
  const presetProducts = all.filter((p) => p.preset === preset)
  return Array.from(new Set(presetProducts.map((p) => p.category)))
}

function applyFilter(
  all: Product[],
  preset: "fnb" | "retail",
  category: string | null,
  search: string
): Product[] {
  let result = all.filter((p) => p.preset === preset)
  if (category) {
    result = result.filter((p) => p.category === category)
  }
  if (search.trim()) {
    const q = search.trim().toLowerCase()
    result = result.filter(
      (p) => p.name.toLowerCase().includes(q) || p.id === search.trim()
    )
  }
  return result
}

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set, get) => ({
  allProducts: SEED_CATALOG.map((p) => ({ ...p })),
  products: SEED_CATALOG.filter((p) => p.preset === "fnb"),
  categories: deriveCategories(SEED_CATALOG, "fnb"),
  search: "",
  selectedCategory: null,
  activePreset: "fnb",

  setSearch: (q) => {
    const { allProducts, activePreset, selectedCategory } = get()
    set({
      search: q,
      products: applyFilter(allProducts, activePreset, selectedCategory, q),
    })
  },

  setCategory: (cat) => {
    const { allProducts, activePreset, search } = get()
    set({
      selectedCategory: cat,
      products: applyFilter(allProducts, activePreset, cat, search),
    })
  },

  syncPreset: (preset) => {
    const { allProducts } = get()
    set({
      activePreset: preset,
      selectedCategory: null,
      search: "",
      categories: deriveCategories(allProducts, preset),
      products: applyFilter(allProducts, preset, null, ""),
    })
  },

  decrementStock: (productId, qty) => {
    const { allProducts, activePreset, selectedCategory, search } = get()
    const updated = allProducts.map((p) =>
      p.id === productId ? { ...p, stock: Math.max(0, p.stock - qty) } : p
    )
    set({
      allProducts: updated,
      products: applyFilter(updated, activePreset, selectedCategory, search),
    })
  },

  restoreStock: (productId, qty) => {
    const { allProducts, activePreset, selectedCategory, search } = get()
    const updated = allProducts.map((p) =>
      p.id === productId ? { ...p, stock: p.stock + qty } : p
    )
    set({
      allProducts: updated,
      products: applyFilter(updated, activePreset, selectedCategory, search),
    })
  },
}),
    {
      name: "kiro-pos-catalog",
      skipHydration: true,
      // Cart is not persisted, so stock reserved by the open cart is added back
      // to avoid losing it after a reload.
      partialize: (state): PersistedCatalog => {
        const reserved = new Map<string, number>()
        for (const item of useCartStore.getState().items) {
          reserved.set(item.productId, (reserved.get(item.productId) ?? 0) + item.quantity)
        }
        const stock: Record<string, number> = {}
        for (const p of state.allProducts) {
          stock[p.id] = p.stock + (reserved.get(p.id) ?? 0)
        }
        return { stock }
      },
      merge: (persisted, current) => {
        const saved = readPersistedStock(persisted)
        const allProducts = SEED_CATALOG.map((p) => {
          const value = Object.hasOwn(saved, p.id) ? saved[p.id] : undefined
          const valid = typeof value === "number" && Number.isFinite(value) && value >= 0
          return { ...p, stock: valid ? Math.floor(value) : p.stock }
        })
        const preset: Preset = current.activePreset
        return {
          ...current,
          allProducts,
          categories: deriveCategories(allProducts, preset),
          products: applyFilter(allProducts, preset, current.selectedCategory, current.search),
        }
      },
    }
  )
)
