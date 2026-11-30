import { matchConfidence } from "@/lib/chat/fuzzy-match.utils"
import {
  AUTO_SELECT_CONFIDENCE,
  MAX_CHOICES,
  cleanInput,
  matchProduct,
} from "@/lib/chat/pos-command-engine"
import type { ChoiceOption } from "@/types/chat.types"
import type { AddClause, EngineError, Intent } from "@/types/intent.types"
import type { Product, Variant } from "@/types/pos.types"

/** Pure helpers that resolve an add clause to a concrete product + variant. */

export type ClauseResolution =
  | { ok: true; product: Product; variant?: Variant }
  | { ok: false; error: EngineError }

export function resolveClause(clause: AddClause, products: Product[]): ClauseResolution {
  const resolved = matchProduct(clause.productPhrase, products)
  if (!resolved.ok) return { ok: false, error: resolved.error }
  const { product } = resolved
  const variants = product.variants
  if (!variants || variants.length === 0) return { ok: true, product }

  const options: ChoiceOption[] = variants.slice(0, MAX_CHOICES).map((v) => ({
    id: v.id,
    label: v.name,
    confidence: 1,
  }))
  if (!clause.variantPhrase) {
    return { ok: false, error: { code: "needs-variant", options } }
  }
  let best: Variant | undefined
  let bestScore = 0
  for (const variant of variants) {
    const score = matchConfidence(clause.variantPhrase, variant.name)
    if (score > bestScore) {
      best = variant
      bestScore = score
    }
  }
  if (!best || bestScore < AUTO_SELECT_CONFIDENCE) {
    return { ok: false, error: { code: "needs-variant", options } }
  }
  return { ok: true, product, variant: best }
}

function replaceAt(text: string, index: number, length: number, replacement: string): string {
  return text.slice(0, index) + replacement + text.slice(index + length)
}

/**
 * Rewrites the original command so that the chosen option is named explicitly.
 * Returns null when the command cannot be rewritten.
 */
export function rewriteCommandWithChoice(
  raw: string,
  intent: Intent,
  pendingKind: "product" | "variant",
  optionLabel: string,
  products: Product[]
): string | null {
  const text = cleanInput(raw)
  const lower = text.toLowerCase()

  if (intent.type === "stock-check") {
    if (pendingKind !== "product") return null
    const index = lower.indexOf(intent.productPhrase.toLowerCase())
    return index < 0
      ? null
      : replaceAt(text, index, intent.productPhrase.length, optionLabel)
  }

  if (intent.type !== "add-items") return null

  for (const clause of intent.clauses) {
    const resolution = resolveClause(clause, products)
    if (resolution.ok) continue
    const code = resolution.error.code

    if (code === "ambiguous-product" && pendingKind === "product") {
      const index = lower.indexOf(clause.productPhrase.toLowerCase())
      return index < 0
        ? null
        : replaceAt(text, index, clause.productPhrase.length, optionLabel)
    }
    if (code === "needs-variant" && pendingKind === "variant") {
      if (clause.variantPhrase) {
        const index = lower.lastIndexOf(clause.variantPhrase.toLowerCase())
        return index < 0
          ? null
          : replaceAt(text, index, clause.variantPhrase.length, optionLabel)
      }
      const index = lower.indexOf(clause.productPhrase.toLowerCase())
      return index < 0
        ? null
        : replaceAt(
            text,
            index,
            clause.productPhrase.length,
            `${clause.productPhrase} ${optionLabel}`
          )
    }
    return null
  }
  return null
}
