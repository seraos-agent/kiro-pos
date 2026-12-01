import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { Product, Variant } from "@/types/pos.types"
import {
  applySeedEdit,
  diffSeedProduct,
  readPersistedDeletedIds,
  readPersistedEdits,
  type ProductEdit,
} from "@/lib/catalog-edits.utils"
import { SEED_CATALOG } from "@/lib/seed-catalog"
// Circular imports with cart-store and held-bills-store are safe: each store only touches
// the others inside callbacks, never while the module loads.
import { useCartStore } from "@/store/cart-store"
import { useHeldBillsStore } from "@/store/held-bills-store"

type Preset = "fnb" | "retail"

const SEED_IDS: ReadonlySet<string> = new Set(SEED_CATALOG.map((p) => p.id))
const SEED_BY_ID: ReadonlyMap<string, Product> = new Map(SEED_CATALOG.map((p) => [p.id, p]))

interface PersistedCatalog {
  stock: Record<string, number>
  customProducts: Product[]
  /** Edits to built-in products, saved as differences from the seed. */
  edits: Record<string, ProductEdit>
  /** Built-in products the cashier deleted. */
  deletedIds: string[]
}

/** The editable fields of a product. Stock is changed through restock instead. */
export interface ProductPatch {
  name: string
  category: string
  basePrice: number
  /** "" removes the photo. */
  imageUrl: string
  /** Existing variants keep their ID. An empty array removes all variants. */
  variants: Variant[]
}

export type UpdateProductResult = "ok" | "not-found" | "variant-in-use"
export type DeleteProductResult = "ok" | "not-found" | "in-cart" | "on-hold"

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
  /** Adds a custom product to the given preset. Returns the stored product. */
  addProduct: (input: NewProductInput) => Product
  /** Adds stock to an existing product. Returns false for an unknown product or invalid quantity. */
  restockProduct: (productId: string, qty: number) => boolean
  /** Replaces the editable fields. Refuses to drop a variant that is in the cart or on a held bill. */
  updateProduct: (productId: string, patch: ProductPatch) => UpdateProductResult
  /** Deletes a product. Refuses while it is in the cart or on a held bill. */
  deleteProduct: (productId: string) => DeleteProductResult
}

export interface NewProductInput {
  name: string
  category: string
  preset: Preset
  basePrice: number
  stock: number
  variants?: Array<{ name: string; price: number }>
  /** Small JPEG data URL from the Add Product form. */
  imageUrl?: string
}

const CUSTOM_ICON = "Package"
const CUSTOM_COLOR = "bg-zinc-600"

function makeCustomId(preset: Preset, existing: Product[]): string {
  let n = existing.filter((p) => p.id.startsWith(`custom-${preset}-`)).length + 1
  while (existing.some((p) => p.id === `custom-${preset}-${n}`)) n += 1
  return `custom-${preset}-${n}`
}

function isCustomProductShape(value: unknown): value is Product {
  if (typeof value !== "object" || value === null) return false
  const p = value as Partial<Product>
  return (
    typeof p.id === "string" &&
    p.id.startsWith("custom-") &&
    typeof p.name === "string" &&
    typeof p.category === "string" &&
    (p.preset === "fnb" || p.preset === "retail") &&
    typeof p.basePrice === "number" &&
    Number.isFinite(p.basePrice) &&
    typeof p.stock === "number" &&
    // Stored photos are our own JPEG data URLs. Anything else is dropped on load.
    (p.imageUrl === undefined || (typeof p.imageUrl === "string" && p.imageUrl.startsWith("data:image/"))) &&
    (p.variants === undefined ||
      (Array.isArray(p.variants) &&
        p.variants.every(
          (v) =>
            typeof v === "object" &&
            v !== null &&
            typeof v.id === "string" &&
            typeof v.name === "string" &&
            typeof v.price === "number"
        )))
  )
}

function readPersistedCustomProducts(persisted: unknown): Product[] {
  if (typeof persisted !== "object" || persisted === null) return []
  const raw = (persisted as { customProducts?: unknown }).customProducts
  if (!Array.isArray(raw)) return []
  return raw.filter(isCustomProductShape).map((p) => ({ ...p }))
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
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id === search.trim() ||
        (p.barcode?.includes(search.trim()) ?? false)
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

  addProduct: (input) => {
    const { allProducts, activePreset, selectedCategory, search } = get()
    const id = makeCustomId(input.preset, allProducts)
    const product: Product = {
      id,
      name: input.name,
      category: input.category,
      preset: input.preset,
      basePrice: input.basePrice,
      stock: input.stock,
      icon: CUSTOM_ICON,
      color: CUSTOM_COLOR,
      ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
      ...(input.variants && input.variants.length > 0
        ? {
            variants: input.variants.map((v, i) => ({
              id: `${id}-v${i + 1}`,
              name: v.name,
              price: v.price,
            })),
          }
        : {}),
    }
    const updated = [...allProducts, product]
    set({
      allProducts: updated,
      categories: deriveCategories(updated, activePreset),
      products: applyFilter(updated, activePreset, selectedCategory, search),
    })
    return product
  },

  restockProduct: (productId, qty) => {
    if (!Number.isInteger(qty) || qty < 1) return false
    const { allProducts } = get()
    if (!allProducts.some((p) => p.id === productId)) return false
    get().restoreStock(productId, qty)
    return true
  },

  updateProduct: (productId, patch) => {
    const { allProducts, activePreset, selectedCategory, search } = get()
    const current = allProducts.find((p) => p.id === productId)
    if (!current) return "not-found"

    // A variant that is in the cart or on a held bill must stay, or that line would break.
    const keptIds = new Set(patch.variants.map((v) => v.id))
    const usedVariantIds = new Set<string>()
    for (const item of useCartStore.getState().items) {
      if (item.productId === productId && item.variantId) usedVariantIds.add(item.variantId)
    }
    for (const bill of useHeldBillsStore.getState().heldBills) {
      for (const item of bill.items) {
        if (item.productId === productId && item.variantId) usedVariantIds.add(item.variantId)
      }
    }
    for (const id of usedVariantIds) {
      if (!keptIds.has(id)) return "variant-in-use"
    }

    const { variants: patchedVariants, imageUrl: patchedImage, ...basic } = patch
    const next: Product = { ...current, ...basic }
    if (patchedImage) next.imageUrl = patchedImage
    else delete next.imageUrl
    if (patchedVariants.length > 0) next.variants = patchedVariants.map((v) => ({ ...v }))
    else delete next.variants

    const updated = allProducts.map((p) => (p.id === productId ? next : p))
    const category = selectedCategory && deriveCategories(updated, activePreset).includes(selectedCategory)
      ? selectedCategory
      : null
    set({
      allProducts: updated,
      selectedCategory: category,
      categories: deriveCategories(updated, activePreset),
      products: applyFilter(updated, activePreset, category, search),
    })
    return "ok"
  },

  deleteProduct: (productId) => {
    const { allProducts, activePreset, selectedCategory, search } = get()
    if (!allProducts.some((p) => p.id === productId)) return "not-found"
    if (useCartStore.getState().items.some((i) => i.productId === productId)) return "in-cart"
    const onHold = useHeldBillsStore
      .getState()
      .heldBills.some((bill) => bill.items.some((i) => i.productId === productId))
    if (onHold) return "on-hold"

    const updated = allProducts.filter((p) => p.id !== productId)
    const categories = deriveCategories(updated, activePreset)
    const category = selectedCategory && categories.includes(selectedCategory) ? selectedCategory : null
    set({
      allProducts: updated,
      selectedCategory: category,
      categories,
      products: applyFilter(updated, activePreset, category, search),
    })
    return "ok"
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
        const customProducts = state.allProducts.filter((p) => !SEED_IDS.has(p.id))
        const edits: Record<string, ProductEdit> = {}
        for (const p of state.allProducts) {
          const seed = SEED_BY_ID.get(p.id)
          const edit = seed ? diffSeedProduct(seed, p) : null
          if (edit) edits[p.id] = edit
        }
        const present = new Set(state.allProducts.map((p) => p.id))
        const deletedIds = SEED_CATALOG.filter((p) => !present.has(p.id)).map((p) => p.id)
        return { stock, customProducts, edits, deletedIds }
      },
      merge: (persisted, current) => {
        const saved = readPersistedStock(persisted)
        const edits = readPersistedEdits(persisted)
        const deleted = readPersistedDeletedIds(persisted)
        const withSavedStock = (p: Product): Product => {
          const value = Object.hasOwn(saved, p.id) ? saved[p.id] : undefined
          const valid = typeof value === "number" && Number.isFinite(value) && value >= 0
          return { ...p, stock: valid ? Math.floor(value) : p.stock }
        }
        const allProducts = [
          ...SEED_CATALOG.filter((p) => !deleted.has(p.id))
            .map((p) => (Object.hasOwn(edits, p.id) ? applySeedEdit(p, edits[p.id]) : p))
            .map(withSavedStock),
          ...readPersistedCustomProducts(persisted).map(withSavedStock),
        ]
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
