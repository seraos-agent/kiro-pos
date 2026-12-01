"use client"
import { useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { AddProductDialog } from "@/components/pos/add-product-dialog"
import { useUiStore } from "@/store/ui-store"
import { useCatalogStore } from "@/store/catalog-store"
import { useCartStore } from "@/store/cart-store"
import { SearchBar } from "@/components/pos/search-bar"
import { CategoryFilter } from "@/components/pos/category-filter"
import { ProductGrid } from "@/components/pos/product-grid"
import { ViewToggle, type ProductViewMode } from "@/components/pos/view-toggle"
import { CartPanel } from "@/components/pos/cart-panel"
import { FloatingCartBar } from "@/components/pos/floating-cart-bar"
import { CartDrawer } from "@/components/pos/cart-drawer"
import { HeldBillsStrip } from "@/components/pos/held-bills-strip"
import { PaymentModal } from "@/components/pos/payment-modal"
import { ReceiptModal } from "@/components/pos/receipt-modal"
import { KiroGhostIcon } from "@/components/chat/kiro-ghost-icon"
import { QuickChatDrawer } from "@/components/chat/quick-chat-drawer"
import { CHAT_LABELS } from "@/lib/chat/chat-labels.utils"
import { ADD_PRODUCT_LABELS, POS_TOOLBAR_LABELS } from "@/lib/pos-labels.utils"
export function PosLayout() {
  const preset = useUiStore((s) => s.preset)
  const syncPreset = useCatalogStore((s) => s.syncPreset)
  const productCount = useCatalogStore((s) => s.products.length)
  const reset = useCartStore((s) => s.reset)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [askKiroOpen, setAskKiroOpen] = useState(false)
  const [addProductOpen, setAddProductOpen] = useState(false)
  const [viewMode, setViewMode] = useState<ProductViewMode>("grid")
  useEffect(() => {
    void useCatalogStore.persist.rehydrate()
  }, [])
  useEffect(() => {
    syncPreset(preset)
    reset()
  }, [preset, syncPreset, reset])
  return (
    <div className="ambient-bg pos-wallpaper flex h-full overflow-hidden bg-background md:gap-3 md:p-3">
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <div className="flex items-center gap-2 px-4 pt-3 pb-2 shrink-0">
          <div className="flex-1 min-w-0">
            <SearchBar />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ViewToggle value={viewMode} onChange={setViewMode} />
            <button
              type="button"
              aria-label={ADD_PRODUCT_LABELS.buttonAriaLabel}
              onClick={() => setAddProductOpen(true)}
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{ADD_PRODUCT_LABELS.button}</span>
            </button>
            <button
              type="button"
              aria-label={CHAT_LABELS.askKiroAriaLabel}
              onClick={() => setAskKiroOpen(true)}
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:px-4"
            >
              <KiroGhostIcon className="size-4" />
              <span className="hidden sm:inline">{CHAT_LABELS.askKiroButton}</span>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3 px-4 pb-2.5 shrink-0">
          <div className="flex-1 min-w-0">
            <CategoryFilter />
          </div>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {POS_TOOLBAR_LABELS.itemCount(productCount)}
          </span>
        </div>
        <HeldBillsStrip />
        <div className="flex-1 overflow-hidden">
          <ProductGrid viewMode={viewMode} />
        </div>
      </div>
      <aside className="hidden md:flex w-80 lg:w-96 shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface/90 backdrop-blur-md shadow-sm">
        <CartPanel className="h-full" />
      </aside>
      <FloatingCartBar onOpen={() => setDrawerOpen(true)} />
      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <QuickChatDrawer open={askKiroOpen} onOpenChange={setAskKiroOpen} />
      <AddProductDialog open={addProductOpen} onOpenChange={setAddProductOpen} />
      <PaymentModal />
      <ReceiptModal />
    </div>
  )
}
