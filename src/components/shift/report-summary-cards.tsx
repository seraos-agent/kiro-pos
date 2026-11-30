import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import type { ReportSummary } from "@/lib/report.utils"
import { formatPrice } from "@/lib/utils"

interface ReportSummaryCardsProps {
  summary: ReportSummary
}

interface SummaryCardProps {
  label: string
  value: string
}

function SummaryCard({ label, value }: SummaryCardProps) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface p-3 sm:p-4">
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-lg font-bold tabular-nums text-foreground sm:text-xl">
        {value}
      </p>
    </div>
  )
}

export function ReportSummaryCards({ summary }: ReportSummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      <SummaryCard
        label={SHIFT_LABELS.reportToday}
        value={formatPrice(summary.todaysRevenue)}
      />
      <SummaryCard
        label={SHIFT_LABELS.reportTransactions}
        value={String(summary.transactionCount)}
      />
      <SummaryCard
        label={SHIFT_LABELS.reportAverageOrder}
        value={formatPrice(summary.averageOrder)}
      />
      <SummaryCard
        label={SHIFT_LABELS.reportVoided}
        value={String(summary.voidedCount)}
      />
    </div>
  )
}
