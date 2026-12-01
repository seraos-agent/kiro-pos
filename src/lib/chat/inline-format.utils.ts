/** Splits text on **bold** markers. Pure, no store access. */

export interface TextSegment {
  text: string
  bold: boolean
}

const BOLD_PATTERN = /\*\*([^*\n]+?)\*\*/g

export function splitBold(input: string): TextSegment[] {
  const segments: TextSegment[] = []
  let cursor = 0
  for (const match of input.matchAll(BOLD_PATTERN)) {
    const start = match.index ?? 0
    if (start > cursor) segments.push({ text: input.slice(cursor, start), bold: false })
    segments.push({ text: match[1], bold: true })
    cursor = start + match[0].length
  }
  if (cursor < input.length) segments.push({ text: input.slice(cursor), bold: false })
  return segments
}
