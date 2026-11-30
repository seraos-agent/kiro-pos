import { RESULT_LABELS } from "@/lib/chat/chat-labels.utils"
import { cn, formatPrice } from "@/lib/utils"
import type { ResultCardData } from "@/types/chat.types"

interface ResultCardProps {
  data: ResultCardData
  /** "parchment" renders ink-on-paper content to sit inside a parchment bubble. */
  variant?: "default" | "parchment"
  /** Lines equal to this text (ignoring case and trailing period) are skipped to avoid a duplicate title. */
  omitLine?: string
}

function normalizeLine(line: string): string {
  return line.trim().replace(/\.$/, "").toLowerCase()
}

export function ResultCard({ data, variant = "default", omitLine }: ResultCardProps) {
  const isParchment = variant === "parchment"
  const omitted = omitLine ? normalizeLine(omitLine) : null
  const lines = data.lines.filter((line, index) => !(index === 0 && omitted !== null && normalizeLine(line) === omitted))
  const hasTotal = data.grandTotal !== undefined

  if (isParchment && lines.length === 0 && !hasTotal) return null

  return (
    <div
      className={cn(
        "mt-2 text-sm",
        isParchment
          ? "mt-2 border-t border-dashed border-[#8B5E3C]/35 pt-2"
          : "rounded-lg border border-border bg-surface-alt p-3"
      )}
    >
      {lines.length > 0 && (
        <ul className="flex flex-col gap-1">
          {lines.map((line, index) => (
            <li
              key={`${index}-${line}`}
              className={cn("tabular-nums", isParchment ? "text-[#2A1810]" : "text-foreground")}
            >
              {line}
            </li>
          ))}
        </ul>
      )}
      {hasTotal && (
        <div
          className={cn(
            "mt-2 flex justify-between border-t pt-2 font-bold",
            isParchment
              ? "border-dashed border-[#8B5E3C]/35 text-[#5C3B24]"
              : "border-border text-foreground"
          )}
        >
          <span>{RESULT_LABELS.grandTotal}</span>
          <span className={cn("tabular-nums", isParchment && "text-[#2A1810]")}>
            {formatPrice(data.grandTotal ?? 0)}
          </span>
        </div>
      )}
    </div>
  )
}
