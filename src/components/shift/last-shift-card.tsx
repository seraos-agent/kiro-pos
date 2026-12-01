import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import { cn, formatPrice } from "@/lib/utils"
import type { ClosedShift } from "@/types/shift.types"

interface LastShiftCardProps {
  shift: ClosedShift | null
}

function formatClosedTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function formatVariance(variance: number): string {
  if (variance === 0) return SHIFT_LABELS.varianceBalanced
  return `${variance > 0 ? "+" : "-"}${formatPrice(Math.abs(variance))}`
}

export function LastShiftCard({ shift }: LastShiftCardProps) {
  return (
    <section className="flex flex-col gap-3 p-5">
      <h2 className="text-sm font-semibold text-foreground">{SHIFT_LABELS.lastShiftTitle}</h2>
      {shift === null ? (
        <p className="text-sm text-muted-foreground">{SHIFT_LABELS.lastShiftEmpty}</p>
      ) : (
        <dl className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between gap-2 text-muted-foreground">
            <dt>{SHIFT_LABELS.cashier}</dt>
            <dd className="truncate text-foreground">{shift.cashierName}</dd>
          </div>
          <div className="flex justify-between gap-2 text-muted-foreground">
            <dt>{SHIFT_LABELS.lastShiftClosed}</dt>
            <dd className="tabular-nums">{formatClosedTime(shift.closedAt)}</dd>
          </div>
          <div className="flex justify-between gap-2 text-muted-foreground">
            <dt>{SHIFT_LABELS.expectedCash}</dt>
            <dd className="tabular-nums">{formatPrice(shift.expectedCash)}</dd>
          </div>
          <div className="flex justify-between gap-2 text-muted-foreground">
            <dt>{SHIFT_LABELS.countedCash}</dt>
            <dd className="tabular-nums">{formatPrice(shift.countedCash)}</dd>
          </div>
          <div className="flex justify-between gap-2 border-t border-border pt-2 font-semibold">
            <dt className="text-foreground">{SHIFT_LABELS.variance}</dt>
            <dd
              className={cn(
                "tabular-nums",
                shift.variance === 0 ? "text-success" : "text-destructive"
              )}
            >
              {formatVariance(shift.variance)}
            </dd>
          </div>
        </dl>
      )}
    </section>
  )
}
