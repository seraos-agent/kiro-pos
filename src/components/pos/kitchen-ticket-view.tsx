import { buildKitchenTicketLines, type ReceiptLine } from "@/lib/receipt.utils"
import { cn } from "@/lib/utils"
import type { Transaction } from "@/types/transaction.types"

interface KitchenTicketViewProps {
  transaction: Transaction
  className?: string
}

const LINE_CLASSES: Record<ReceiptLine["kind"], string> = {
  title: "text-center text-lg font-bold uppercase",
  meta: "text-sm",
  item: "mt-2 text-lg font-bold",
  detail: "pl-4 text-sm",
  row: "text-sm",
  emphasis: "text-base font-bold",
}

export function KitchenTicketView({
  transaction,
  className,
}: KitchenTicketViewProps) {
  const lines = buildKitchenTicketLines(transaction)

  return (
    <div
      id="kitchen-ticket-print"
      className={cn(
        "print-area w-full max-w-xs bg-white p-4 font-mono text-black",
        className
      )}
    >
      {lines.map((line, index) => (
        <div
          key={`${line.kind}-${index}`}
          className={cn(
            "flex items-baseline justify-between gap-2",
            LINE_CLASSES[line.kind]
          )}
        >
          <span className={line.kind === "title" ? "w-full" : undefined}>
            {line.label}
          </span>
          {line.value !== undefined && (
            <span className="shrink-0 text-right tabular-nums">
              {line.value}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
