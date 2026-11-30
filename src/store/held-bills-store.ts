import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { CartItem, OrderConfig } from "@/types/pos.types"
import type { HeldBill } from "@/types/transaction.types"
import { useCatalogStore } from "@/store/catalog-store"

type Preset = "fnb" | "retail"

interface HeldBillsState {
  heldBills: HeldBill[]
  addHeldBill: (items: CartItem[], orderConfig: OrderConfig, preset: Preset) => HeldBill
  removeHeldBill: (id: string) => void
  discardHeldBill: (id: string) => void
  getHeldBill: (id: string) => HeldBill | undefined
}

export function filterHeldBillsByPreset(bills: HeldBill[], preset: Preset): HeldBill[] {
  return bills.filter((bill) => bill.preset === preset)
}

function generateHeldBillId(existing: HeldBill[]): string {
  const base =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  const id = `HOLD-${base}`
  return existing.some((b) => b.id === id) ? generateHeldBillId(existing) : id
}

function cloneOrderConfig(config: OrderConfig): OrderConfig {
  return {
    ...config,
    orderDiscount: config.orderDiscount ? { ...config.orderDiscount } : undefined,
  }
}

function cloneItems(items: CartItem[]): CartItem[] {
  return items.map((item) => ({
    ...item,
    manualDiscount: item.manualDiscount ? { ...item.manualDiscount } : undefined,
  }))
}

export const useHeldBillsStore = create<HeldBillsState>()(
  persist(
    (set, get) => ({
      heldBills: [],

      addHeldBill: (items, orderConfig, preset) => {
        const bill: HeldBill = {
          id: generateHeldBillId(get().heldBills),
          items: cloneItems(items),
          orderConfig: cloneOrderConfig(orderConfig),
          preset,
          createdAt: new Date().toISOString(),
        }
        set((state) => ({ heldBills: [...state.heldBills, bill] }))
        return bill
      },

      // Used by resume: removes the bill, stock stays reserved/unchanged.
      removeHeldBill: (id) =>
        set((state) => ({
          heldBills: state.heldBills.filter((bill) => bill.id !== id),
        })),

      // Used by delete: removes the bill and restores stock for each item.
      discardHeldBill: (id) => {
        const bill = get().heldBills.find((b) => b.id === id)
        if (!bill) return
        set((state) => ({
          heldBills: state.heldBills.filter((b) => b.id !== id),
        }))
        const { restoreStock } = useCatalogStore.getState()
        for (const item of bill.items) {
          restoreStock(item.productId, item.quantity)
        }
      },

      getHeldBill: (id) => get().heldBills.find((bill) => bill.id === id),
    }),
    {
      name: "kiro-pos-held-bills",
      partialize: (state) => ({ heldBills: state.heldBills }),
    }
  )
)
