import type { Product } from "@/types/pos.types"

const EAN13_BODY_LENGTH = 12
const DEMO_PREFIX = "899"

/** EAN-13 check digit for a 12-digit body. */
export function ean13CheckDigit(body: string): number {
  let sum = 0
  for (let i = 0; i < body.length; i += 1) {
    sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3)
  }
  return (10 - (sum % 10)) % 10
}

export function isValidEan13(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false
  return ean13CheckDigit(code.slice(0, EAN13_BODY_LENGTH)) === Number(code[EAN13_BODY_LENGTH])
}

/** Deterministic demo barcode for a sequence number, e.g. 1 -> 8990000000013. */
export function demoBarcode(sequence: number): string {
  const body = (DEMO_PREFIX + String(sequence).padStart(EAN13_BODY_LENGTH - DEMO_PREFIX.length, "0")).slice(
    0,
    EAN13_BODY_LENGTH
  )
  return body + ean13CheckDigit(body)
}

/** Exact barcode match inside one preset. Returns undefined for blank or unknown codes. */
export function findProductByBarcode(
  products: readonly Product[],
  preset: Product["preset"],
  code: string
): Product | undefined {
  const trimmed = code.trim()
  if (trimmed === "") return undefined
  return products.find((p) => p.preset === preset && p.barcode === trimmed)
}
