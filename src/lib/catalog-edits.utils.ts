import type { Product, Variant } from "@/types/pos.types"

/**
 * Pure helpers that save edits to the built-in (seed) products as small differences,
 * so a reload restores them and Reset Demo Data brings the original back.
 * No store access.
 */

/** Only the fields that differ from the seed product are present. */
export interface ProductEdit {
  name?: string
  category?: string
  basePrice?: number
  /** "" means the photo was removed. */
  imageUrl?: string
  /** An empty array means the variants were removed. */
  variants?: Variant[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function sameVariants(a: Variant[], b: Variant[]): boolean {
  return (
    a.length === b.length &&
    a.every((v, i) => v.id === b[i].id && v.name === b[i].name && v.price === b[i].price)
  )
}

/** Returns what changed between a seed product and its current state, or null if nothing did. */
export function diffSeedProduct(seed: Product, current: Product): ProductEdit | null {
  const edit: ProductEdit = {}
  if (current.name !== seed.name) edit.name = current.name
  if (current.category !== seed.category) edit.category = current.category
  if (current.basePrice !== seed.basePrice) edit.basePrice = current.basePrice
  if ((current.imageUrl ?? "") !== (seed.imageUrl ?? "")) edit.imageUrl = current.imageUrl ?? ""
  if (!sameVariants(current.variants ?? [], seed.variants ?? [])) {
    edit.variants = (current.variants ?? []).map((v) => ({ ...v }))
  }
  return Object.keys(edit).length > 0 ? edit : null
}

/** Applies a saved edit on top of the seed product. Stock is handled separately. */
export function applySeedEdit(seed: Product, edit: ProductEdit): Product {
  const product: Product = { ...seed }
  if (edit.name !== undefined) product.name = edit.name
  if (edit.category !== undefined) product.category = edit.category
  if (edit.basePrice !== undefined) product.basePrice = edit.basePrice
  if (edit.imageUrl !== undefined) {
    if (edit.imageUrl === "") delete product.imageUrl
    else product.imageUrl = edit.imageUrl
  }
  if (edit.variants !== undefined) {
    if (edit.variants.length === 0) delete product.variants
    else product.variants = edit.variants.map((v) => ({ ...v }))
  }
  return product
}

function readVariants(value: unknown): Variant[] | undefined {
  if (!Array.isArray(value)) return undefined
  const variants: Variant[] = []
  for (const v of value) {
    if (
      !isRecord(v) ||
      typeof v.id !== "string" ||
      typeof v.name !== "string" ||
      typeof v.price !== "number" ||
      !Number.isFinite(v.price)
    ) {
      return undefined
    }
    variants.push({ id: v.id, name: v.name, price: v.price })
  }
  return variants
}

/** Reads saved edits from storage. Malformed fields are dropped. Never throws. */
export function readPersistedEdits(persisted: unknown): Record<string, ProductEdit> {
  if (!isRecord(persisted) || !isRecord(persisted.edits)) return {}
  const result: Record<string, ProductEdit> = {}
  for (const [id, raw] of Object.entries(persisted.edits)) {
    if (!isRecord(raw)) continue
    const edit: ProductEdit = {}
    if (typeof raw.name === "string" && raw.name.trim() !== "") edit.name = raw.name
    if (typeof raw.category === "string" && raw.category.trim() !== "") edit.category = raw.category
    if (typeof raw.basePrice === "number" && Number.isFinite(raw.basePrice) && raw.basePrice > 0) {
      edit.basePrice = raw.basePrice
    }
    if (typeof raw.imageUrl === "string" && (raw.imageUrl === "" || raw.imageUrl.startsWith("data:image/"))) {
      edit.imageUrl = raw.imageUrl
    }
    const variants = readVariants(raw.variants)
    if (variants) edit.variants = variants
    if (Object.keys(edit).length > 0) result[id] = edit
  }
  return result
}

export function readPersistedDeletedIds(persisted: unknown): Set<string> {
  if (!isRecord(persisted) || !Array.isArray(persisted.deletedIds)) return new Set()
  return new Set(persisted.deletedIds.filter((id): id is string => typeof id === "string"))
}

/** Next variant ID for a product that does not collide with the ones it already has. */
export function nextVariantId(productId: string, taken: ReadonlySet<string>): string {
  let n = taken.size + 1
  while (taken.has(`${productId}-v${n}`)) n += 1
  return `${productId}-v${n}`
}
