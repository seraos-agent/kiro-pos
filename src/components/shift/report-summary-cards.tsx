import { Ban, Receipt, TrendingUp, Wallet, type LucideIcon } from "lucide-react"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import type { ReportSummary } from "@/lib/report.utils"
import { formatPrice } from "@/lib/utils"

interface ReportSummaryCardsProps {
  summary: ReportSummary
}

interface SummaryCardProps {
  label: string
  value: string
  icon: LucideIcon
}

function SummaryCard({ label, value, icon: Icon }: SummaryCardProps) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-surface/90 p-3 shadow-sm backdrop-blur-md sm:p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
        <Icon size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs leading-tight text-muted-foreground">{label}</p>
        <p className="mt-0.5 whitespace-nowrap text-lg font-bold tabular-nums text-foreground">
          {value}
        </p>
      </div>
    </div>
  )
}

export function ReportSummaryCards({ summary }: ReportSummaryCardsProps) {
  return (
    <div className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3 min-[1700px]:grid-cols-4">
      <SummaryCard
        label={SHIFT_LABELS.reportToday}
        value={formatPrice(summary.todaysRevenue)}
        icon={Wallet}
      />
      <SummaryCard
        label={SHIFT_LABELS.reportTransactions}
        value={String(summary.transactionCount)}
        icon={Receipt}
      />
      <SummaryCard
        label={SHIFT_LABELS.reportAverageOrder}
        value={formatPrice(summary.averageOrder)}
        icon={TrendingUp}
      />
      <SummaryCard
        label={SHIFT_LABELS.reportVoided}
        value={String(summary.voidedCount)}
        icon={Ban}
      />
    </div>
  )
}
