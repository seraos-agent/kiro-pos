import { buildReceiptLines, type ReceiptLine } from "@/lib/receipt.utils"
import { cn } from "@/lib/utils"
import type { Transaction } from "@/types/transaction.types"

interface ReceiptViewProps {
  transaction: Transaction
  storeName?: string
  className?: string
}

const LINE_CLASSES: Record<ReceiptLine["kind"], string> = {
  title: "text-center text-base font-bold",
  meta: "text-xs",
  item: "mt-1 text-sm font-medium",
  detail: "pl-3 text-xs text-muted-foreground",
  row: "text-sm",
  emphasis: "mt-1 border-t border-dashed border-current pt-1 text-base font-bold",
}

export function ReceiptView({
  transaction,
  storeName,
  className,
}: ReceiptViewProps) {
  const lines = buildReceiptLines(transaction, storeName)

  return (
    <div
      id="receipt-print"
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
