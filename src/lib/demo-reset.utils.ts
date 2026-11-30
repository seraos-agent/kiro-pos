import { SEED_CATALOG } from "@/lib/seed-catalog"
import { useCartStore } from "@/store/cart-store"
import { useCatalogStore } from "@/store/catalog-store"
import { useChatStore } from "@/store/chat-store"
import { useHeldBillsStore } from "@/store/held-bills-store"
import { useShiftStore } from "@/store/shift-store"
import { useTransactionStore } from "@/store/transaction-store"

/**
 * Restores all demo data to its initial state. Theme and preset in ui-store are left untouched.
 * Persisted stores write their cleared state to localStorage through their persist middleware.
 */
export function resetDemoData(): void {
  // Clear the cart first: its reset() adds reserved stock back to the catalog,
  // which the seed restore below then overwrites.
  useCartStore.getState().reset()

  useCatalogStore.setState({ allProducts: SEED_CATALOG.map((p) => ({ ...p })) })
  // Recomputes products and categories for the current preset (and clears search/category filters).
  useCatalogStore.getState().syncPreset(useCatalogStore.getState().activePreset)

  useTransactionStore.setState({ transactions: [], lastInvoiceId: null })
  useHeldBillsStore.setState({ heldBills: [] })
  useChatStore.getState().clearChat()
  useShiftStore.getState().resetShiftData()
}
