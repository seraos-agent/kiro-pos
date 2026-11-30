import type { ChoiceOption } from "@/types/chat.types"
import type { Product } from "@/types/pos.types"

/** Highest score a non-exact match can reach, so exact matches always win. */
const PARTIAL_MATCH_CAP = 0.95
const SUBSTRING_BASE = 0.7
const SUBSTRING_SPAN = 0.25

/** Lowercase, strip diacritics and punctuation, collapse whitespace. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length

  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const curr: number[] = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
    }
    prev = curr
  }
  return prev[b.length]
}

function similarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
  return 1 - levenshtein(a, b) / maxLen
}

/**
 * Confidence in [0, 1] that `phrase` refers to `candidateName`.
 * Exact normalized match = 1; substring matches are boosted by coverage;
 * otherwise normalized Levenshtein similarity (best of whole-string and
 * per-token comparison), capped below 1.
 */
export function matchConfidence(phrase: string, candidateName: string): number {
  const p = normalize(phrase)
  const c = normalize(candidateName)
  if (p.length === 0 || c.length === 0) return 0
  if (p === c) return 1

  let score = similarity(p, c)

  const cTokens = c.split(" ")
  for (const token of cTokens) {
    // Phrase typed against a single word of a multi-word name.
    score = Math.max(score, similarity(p, token) * (token.length / c.length + 0.5) * 0.7)
  }

  if (c.includes(p)) {
    score = Math.max(score, SUBSTRING_BASE + SUBSTRING_SPAN * (p.length / c.length))
  } else if (p.includes(c)) {
    score = Math.max(score, SUBSTRING_BASE + SUBSTRING_SPAN * (c.length / p.length))
  }

  return Math.min(PARTIAL_MATCH_CAP, Math.max(0, score))
}

/** Score every product against the phrase; highest confidence first. */
export function rankProducts(phrase: string, products: Product[]): ChoiceOption[] {
  return products
    .map((product, index) => ({
      index,
      option: {
        id: product.id,
        label: product.name,
        confidence: matchConfidence(phrase, product.name),
      } satisfies ChoiceOption,
    }))
    .sort((a, b) => b.option.confidence - a.option.confidence || a.index - b.index)
    .map((entry) => entry.option)
}
