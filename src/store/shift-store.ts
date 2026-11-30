import { create } from "zustand"
import { persist } from "zustand/middleware"
import { roundHalfUp } from "@/lib/money.utils"
import type { ActiveShift, CashMovement, ClosedShift } from "@/types/shift.types"

interface ShiftState {
  activeShift: ActiveShift | null
  closedShifts: ClosedShift[]

  /** No-ops and returns false if a shift is already active or input is invalid. */
  openShift: (cashierName: string, openingFloat: number) => boolean
  /** No-ops and returns false if amount is not a finite number > 0, reason is blank, or there is no
   *  active shift. When type is "out" and expectedCash is provided, also returns false
   *  if amount > expectedCash. */
  addCashMovement: (
    type: "in" | "out",
    amount: number,
    reason: string,
    expectedCash?: number
  ) => boolean
  /** No-ops and returns null if there is no active shift, countedCash is negative or non-finite,
   *  or cashSalesNet is non-finite. Expected cash is computed internally as
   *  openingFloat + cashSalesNet + cash in - cash out. */
  closeShift: (countedCash: number, cashSalesNet: number) => ClosedShift | null
  resetShiftData: () => void
}

function generateId(prefix: string): string {
  const base =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  return `${prefix}-${base}`
}

export const useShiftStore = create<ShiftState>()(
  persist(
    (set, get) => ({
      activeShift: null,
      closedShifts: [],

      openShift: (cashierName, openingFloat) => {
        if (get().activeShift) return false
        const name = cashierName.trim()
        if (name === "") return false
        if (!Number.isFinite(openingFloat) || openingFloat < 0) return false

        const shift: ActiveShift = {
          id: generateId("SHIFT"),
          cashierName: name,
          openedAt: new Date().toISOString(),
          openingFloat: roundHalfUp(openingFloat),
          cashMovements: [],
        }
        set({ activeShift: shift })
        return true
      },

      addCashMovement: (type, amount, reason, expectedCash) => {
        const shift = get().activeShift
        if (!shift) return false
        if (!Number.isFinite(amount) || amount <= 0) return false
        const trimmedReason = reason.trim()
        if (trimmedReason === "") return false
        const rounded = roundHalfUp(amount)
        if (rounded <= 0) return false
        if (
          type === "out" &&
          expectedCash !== undefined &&
          rounded > expectedCash
        ) {
          return false
        }

        const movement: CashMovement = {
          id: generateId("CM"),
          type,
          amount: rounded,
          reason: trimmedReason,
          timestamp: new Date().toISOString(),
        }
        set({
          activeShift: {
            ...shift,
            cashMovements: [...shift.cashMovements, movement],
          },
        })
        return true
      },

      closeShift: (countedCash, cashSalesNet) => {
        const shift = get().activeShift
        if (!shift) return null
        if (!Number.isFinite(countedCash) || countedCash < 0) return null
        if (!Number.isFinite(cashSalesNet)) return null

        let cashIn = 0
        let cashOut = 0
        for (const m of shift.cashMovements) {
          if (m.type === "in") cashIn += m.amount
          else cashOut += m.amount
        }
        const expected = roundHalfUp(
          shift.openingFloat + cashSalesNet + cashIn - cashOut
        )
        const counted = roundHalfUp(countedCash)
        const closed: ClosedShift = {
          id: shift.id,
          cashierName: shift.cashierName,
          openedAt: shift.openedAt,
          closedAt: new Date().toISOString(),
          openingFloat: shift.openingFloat,
          cashMovements: shift.cashMovements,
          expectedCash: expected,
          countedCash: counted,
          variance: roundHalfUp(counted - expected),
        }
        set((state) => ({
          activeShift: null,
          closedShifts: [...state.closedShifts, closed],
        }))
        return closed
      },

      resetShiftData: () => set({ activeShift: null, closedShifts: [] }),
    }),
    {
      name: "kiro-pos-shift",
      skipHydration: true,
      partialize: (state) => ({
        activeShift: state.activeShift,
        closedShifts: state.closedShifts,
      }),
    }
  )
)
