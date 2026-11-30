import type { ActiveShift } from "@/types/shift.types"
import { sumCashMovements } from "@/lib/shift.utils"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import { formatPrice } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

interface ActiveShiftStatusProps {
  shift: ActiveShift
  expectedCash: number
  onCashInOut: () => void
  onCloseShift: () => void
}

interface StatRowProps {
  label: string
  value: string
  emphasized?: boolean
}

function StatRow({ label, value, emphasized = false }: StatRowProps) {
  return (
    <div
      className={
        emphasized
          ? "flex justify-between border-t border-border pt-2 text-base font-bold text-foreground"
          : "flex justify-between text-sm text-muted-foreground"
      }
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  )
}

function formatStartTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function ActiveShiftStatus({
  shift,
  expectedCash,
  onCashInOut,
  onCloseShift,
}: ActiveShiftStatusProps) {
  const cashIn = sumCashMovements(shift.cashMovements, "in")
  const cashOut = sumCashMovements(shift.cashMovements, "out")

  return (
    <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <Badge className="border-success/40 bg-success/15 text-success">
          {SHIFT_LABELS.shiftOpenBadge}
        </Badge>
        <span className="text-xs text-muted-foreground tabular-nums">
          {SHIFT_LABELS.startedAt} {formatStartTime(shift.openedAt)}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{SHIFT_LABELS.cashier}</span>
          <span className="text-foreground">{shift.cashierName}</span>
        </div>
        <StatRow
          label={SHIFT_LABELS.openingFloat}
          value={formatPrice(shift.openingFloat)}
        />
        <StatRow label={SHIFT_LABELS.cashIn} value={formatPrice(cashIn)} />
        <StatRow label={SHIFT_LABELS.cashOut} value={formatPrice(cashOut)} />
        <StatRow
          label={SHIFT_LABELS.expectedCash}
          value={formatPrice(expectedCash)}
          emphasized
        />
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCashInOut}
          className="h-11 flex-1 text-sm font-semibold"
        >
          {SHIFT_LABELS.cashInOut}
        </Button>
        <Button
          type="button"
          onClick={onCloseShift}
          className="h-11 flex-1 text-sm font-semibold"
        >
          {SHIFT_LABELS.closeShift}
        </Button>
      </div>
    </div>
  )
}
