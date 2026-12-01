import { Banknote, CreditCard, QrCode, type LucideIcon } from "lucide-react"
import type { PaymentBreakdownRow } from "@/lib/report.utils"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import { formatPrice } from "@/lib/utils"
import type { PaymentMethod } from "@/types/transaction.types"

interface PaymentBreakdownCardProps {
  rows: PaymentBreakdownRow[]
}

const METHOD_ICONS: Record<PaymentMethod, LucideIcon> = {
  Cash: Banknote,
  Card: CreditCard,
  "QR Pay": QrCode,
}

export function PaymentBreakdownCard({ rows }: PaymentBreakdownCardProps) {
  const total = rows.reduce((sum, row) => sum + row.amount, 0)

  return (
    <section className="flex flex-col gap-3 p-5">
      <h2 className="text-sm font-semibold text-foreground">{SHIFT_LABELS.paymentBreakdownTitle}</h2>
      {total <= 0 ? (
        <p className="text-sm text-muted-foreground">{SHIFT_LABELS.paymentBreakdownEmpty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => {
            const Icon = METHOD_ICONS[row.method]
            const share = total > 0 ? Math.round((row.amount / total) * 100) : 0
            return (
              <li key={row.method} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2 text-foreground">
                    <Icon size={15} className="shrink-0 text-accent" aria-hidden="true" />
                    <span className="truncate">{row.method}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {SHIFT_LABELS.paymentCount(row.count)}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-foreground">
                    {formatPrice(row.amount)}
                  </span>
                </div>
                {/* SVG attributes carry the dynamic width, so no inline style is needed. */}
                <svg
                  role="img"
                  aria-label={`${row.method} ${share}%`}
                  className="h-1.5 w-full"
                  preserveAspectRatio="none"
                >
                  <rect width="100%" height="100%" rx="3" className="fill-surface-alt" />
                  <rect width={`${share}%`} height="100%" rx="3" className="fill-accent" />
                </svg>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
