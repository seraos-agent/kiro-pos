import { create } from "zustand"
import { persist } from "zustand/middleware"

export type Theme = "light" | "dark"
export type BusinessPreset = "fnb" | "retail"
export type ActiveView = "pos" | "chat" | "shift" | "settings"

interface UiState {
  theme: Theme
  preset: BusinessPreset
  activeView: ActiveView
  paymentOpen: boolean
  receiptTransactionId: string | null

  openPayment: () => void
  closePayment: () => void
  openReceipt: (transactionId: string) => void
  closeReceipt: () => void
  setTheme: (theme: Theme) => void
  setPreset: (preset: BusinessPreset) => void
  setActiveView: (view: ActiveView) => void
  togglePreset: () => void
  cycleTheme: () => void
}

const THEME_CYCLE: Theme[] = ["light", "dark"]

/** Any stored value other than "light" (including the retired "kiroween") is treated as "dark". */
function normalizeTheme(value: unknown): Theme {
  return value === "light" ? "light" : "dark"
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: "dark",
      preset: "fnb",
      activeView: "pos",
      paymentOpen: false,
      receiptTransactionId: null,

      openPayment: () => set({ paymentOpen: true }),
      closePayment: () => set({ paymentOpen: false }),
      openReceipt: (transactionId) => set({ receiptTransactionId: transactionId }),
      closeReceipt: () => set({ receiptTransactionId: null }),

      setTheme: (theme) => set({ theme }),
      setPreset: (preset) => set({ preset }),
      setActiveView: (view) => set({ activeView: view }),

      togglePreset: () =>
        set((state) => ({
          preset: state.preset === "fnb" ? "retail" : "fnb",
        })),

      cycleTheme: () =>
        set((state) => {
          const currentIndex = THEME_CYCLE.indexOf(state.theme)
          const nextIndex = (currentIndex + 1) % THEME_CYCLE.length
          return { theme: THEME_CYCLE[nextIndex] }
        }),
    }),
    {
      name: "kiro-pos-ui",
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<UiState>
        return { ...current, ...saved, theme: normalizeTheme(saved.theme) }
      },
      partialize: (state) => ({
        theme: state.theme,
        preset: state.preset,
        activeView: state.activeView,
      }),
    }
  )
)
