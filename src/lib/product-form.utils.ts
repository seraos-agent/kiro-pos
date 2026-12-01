import { roundHalfUp } from "@/lib/money.utils"
import type { Product } from "@/types/pos.types"

/** Pure validation for the Add Product and Restock forms. No store access. */

export const PRODUCT_LIMITS = {
  nameMax: 60,
  categoryMax: 60,
  priceMax: 100_000,
  stockMax: 100_000,
  variantsMax: 6,
} as const

export interface ProductFormValues {
  name: string
  category: string
  price: string
  stock: string
  /** `id` is set for variants that already exist (edit mode), so they keep their ID. */
  variants: Array<{ id?: string; name: string; price: string }>
}

export type ProductFormErrorCode =
  | "nameRequired"
  | "nameTooLong"
  | "nameDuplicate"
  | "categoryRequired"
  | "categoryTooLong"
  | "priceInvalid"
  | "stockInvalid"
  | "variantInvalid"
  | "variantDuplicate"

export interface ProductFormErrors {
  name?: ProductFormErrorCode
  category?: ProductFormErrorCode
  price?: ProductFormErrorCode
  stock?: ProductFormErrorCode
  variants?: ProductFormErrorCode
}

export interface ValidProduct {
  name: string
  category: string
  basePrice: number
  stock: number
  variants: Array<{ id?: string; name: string; price: number }>
}

export type ProductFormResult =
  | { ok: true; value: ValidProduct }
  | { ok: false; errors: ProductFormErrors }

export function parsePrice(raw: string): number | null {
  const text = raw.trim().replace(",", ".")
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null
  const value = Number(text)
  return value > 0 && value <= PRODUCT_LIMITS.priceMax ? roundHalfUp(value) : null
}

/** Whole number of 0 or more, up to the stock limit. */
export function parseStock(raw: string): number | null {
  const text = raw.trim()
  if (!/^\d+$/.test(text)) return null
  const value = Number(text)
  return value <= PRODUCT_LIMITS.stockMax ? value : null
}

/** Whole number of 1 or more, for restocking. */
export function parseRestockQuantity(raw: string): number | null {
  const value = parseStock(raw)
  return value !== null && value >= 1 ? value : null
}

/**
 * Validates the form against the products of the active preset.
 * A category that matches an existing one (ignoring case) reuses that spelling.
 */
export function validateProductForm(
  values: ProductFormValues,
  presetProducts: Product[],
  /** The product being edited, so it does not clash with its own name. */
  excludeProductId?: string
): ProductFormResult {
  const errors: ProductFormErrors = {}

  const name = values.name.trim()
  if (name.length === 0) errors.name = "nameRequired"
  else if (name.length > PRODUCT_LIMITS.nameMax) errors.name = "nameTooLong"
  else if (
    presetProducts.some((p) => p.id !== excludeProductId && p.name.toLowerCase() === name.toLowerCase())
  ) {
    errors.name = "nameDuplicate"
  }

  const typedCategory = values.category.trim()
  let category = typedCategory
  if (typedCategory.length === 0) errors.category = "categoryRequired"
  else if (typedCategory.length > PRODUCT_LIMITS.categoryMax) errors.category = "categoryTooLong"
  else {
    const known = presetProducts.find(
      (p) => p.category.toLowerCase() === typedCategory.toLowerCase()
    )
    if (known) category = known.category
  }

  const basePrice = parsePrice(values.price)
  if (basePrice === null) errors.price = "priceInvalid"

  const stock = parseStock(values.stock)
  if (stock === null) errors.stock = "stockInvalid"

  // Rows left completely empty are ignored. A half-filled row is an error.
  const variants: Array<{ id?: string; name: string; price: number }> = []
  const seen = new Set<string>()
  for (const row of values.variants) {
    const variantName = row.name.trim()
    const variantPriceRaw = row.price.trim()
    if (variantName.length === 0 && variantPriceRaw.length === 0) continue
    const variantPrice = parsePrice(variantPriceRaw)
    if (
      variantName.length === 0 ||
      variantName.length > PRODUCT_LIMITS.nameMax ||
      variantPrice === null
    ) {
      errors.variants = "variantInvalid"
      break
    }
    if (seen.has(variantName.toLowerCase())) {
      errors.variants = "variantDuplicate"
      break
    }
    seen.add(variantName.toLowerCase())
    variants.push({
      ...(row.id ? { id: row.id } : {}),
      name: variantName,
      price: variantPrice,
    })
  }
  if (!errors.variants && variants.length > PRODUCT_LIMITS.variantsMax) {
    errors.variants = "variantInvalid"
  }

  if (Object.keys(errors).length > 0 || basePrice === null || stock === null) {
    return { ok: false, errors }
  }
  return { ok: true, value: { name, category, basePrice, stock, variants } }
}
