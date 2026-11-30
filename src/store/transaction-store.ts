import { create } from "zustand"
import { persist } from "zustand/middleware"
import { formatInvoiceDate, nextInvoiceId } from "@/lib/invoice-id.utils"
import { useCatalogStore } from "@/store/catalog-store"
import type { NewTransactionInput, Transaction } from "@/types/transaction.types"

interface TransactionState {
  transactions: Transaction[]
  lastInvoiceId: string | null
  addTransaction: (input: NewTransactionInput) => Transaction
  /** Marks the most recent PAID transaction as VOIDED and returns it, or null if none. Does not touch stock or cart. */
  voidLastTransaction: () => Transaction | null
  /** Marks the PAID transaction with the given id as VOIDED, restores its item stock to the catalog exactly once, and returns it. Returns null (no changes) if the id is missing or not PAID. */
  voidTransactionById: (id: string) => Transaction | null
}

export const useTransactionStore = create<TransactionState>()(
  persist(
    (set, get) => ({
      transactions: [],
      lastInvoiceId: null,

      addTransaction: (input) => {
        const now = new Date()
        const { lastInvoiceId } = get()
        // A different local date means no previous ID, so the sequence restarts at 001.
        const lastForToday =
          lastInvoiceId !== null &&
          lastInvoiceId.startsWith(`INV-${formatInvoiceDate(now)}-`)
            ? lastInvoiceId
            : null
        const id = nextInvoiceId(now, lastForToday)
        const cashTendered = input.paymentParts
          .filter((line) => line.method === "Cash")
          .reduce((sum, line) => sum + line.amount, 0)

        const transaction: Transaction = {
          id,
          timestamp: now.toISOString(),
          preset: input.preset,
          orderType: input.orderType,
          tableNumber: input.tableNumber,
          items: input.items,
          totals: input.totals,
          paymentParts: input.paymentParts,
          cashTendered,
          changeAmount: input.changeAmount,
          status: "PAID",
        }

        set((state) => ({
          transactions: [...state.transactions, transaction],
          lastInvoiceId: id,
        }))
        return transaction
      },

      voidLastTransaction: () => {
        const { transactions } = get()
        let index = -1
        for (let i = transactions.length - 1; i >= 0; i--) {
          if (transactions[i].status === "PAID") {
            index = i
            break
          }
        }
        if (index === -1) return null

        const voided: Transaction = { ...transactions[index], status: "VOIDED" }
        set({
          transactions: transactions.map((t, i) => (i === index ? voided : t)),
        })
        return voided
      },

      voidTransactionById: (id) => {
        const { transactions } = get()
        const index = transactions.findIndex((t) => t.id === id && t.status === "PAID")
        if (index === -1) return null

        const voided: Transaction = { ...transactions[index], status: "VOIDED" }
        set({
          transactions: transactions.map((t, i) => (i === index ? voided : t)),
        })
        const { restoreStock } = useCatalogStore.getState()
        for (const item of voided.items) {
          restoreStock(item.productId, item.quantity)
        }
        return voided
      },
    }),
    {
      name: "kiro-pos-transactions",
      partialize: (state) => ({
        transactions: state.transactions,
        lastInvoiceId: state.lastInvoiceId,
      }),
    }
  )
)
