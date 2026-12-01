import { TransactionRow } from "@/components/shift/transaction-row"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import type { Transaction } from "@/types/transaction.types"

interface TransactionListProps {
  transactions: Transaction[]
  onVoid: (transactionId: string) => void
}

export function TransactionList({ transactions, onVoid }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-muted-foreground">{SHIFT_LABELS.emptyState}</p>
    )
  }

  return (
    <ul className="flex flex-col divide-y divide-border">
      {transactions.map((transaction) => (
        <TransactionRow
          key={transaction.id}
          transaction={transaction}
          onVoid={onVoid}
        />
      ))}
    </ul>
  )
}
