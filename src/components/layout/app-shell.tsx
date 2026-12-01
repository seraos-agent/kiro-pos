"use client"

import { useEffect, useState } from "react"
import { ThemeProvider } from "@/components/layout/theme-provider"
import {
  DesktopSidebar,
  MobileDrawer,
  MobileTopBar,
} from "@/components/layout/sidebar"
import { MainContent } from "@/components/layout/main-content"
import { useShiftStore } from "@/store/shift-store"
import { useCatalogStore } from "@/store/catalog-store"
import { useUiStore } from "@/store/ui-store"
import type { BusinessPreset } from "@/store/ui-store"

export interface AppShellProps {
  /** Preset forced by the route (e.g. /cafe, /retail). "/" omits it and keeps the last preset. */
  initialPreset?: BusinessPreset
}

export function AppShell({ initialPreset }: AppShellProps = {}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // shift-store uses skipHydration; rehydrate on the client so SSR and first render match.
  useEffect(() => {
    void useShiftStore.persist.rehydrate()
  }, [])

  // catalog-store also uses skipHydration. Rehydrate here so views other than /pos
  // (e.g. shift void -> restoreStock) never operate on un-hydrated stock.
  // Safe alongside pos-layout's rehydrate: the cart is not persisted and is empty on mount,
  // so re-merging persisted stock cannot discard reserved stock. pos-layout's syncPreset
  // runs afterwards and re-derives the filtered products.
  useEffect(() => {
    void useCatalogStore.persist.rehydrate()
  }, [])

  // Route-forced preset; runs after mount so SSR and first render match.
  useEffect(() => {
    if (initialPreset && useUiStore.getState().preset !== initialPreset) {
      useUiStore.getState().setPreset(initialPreset)
    }
  }, [initialPreset])

  return (
    <ThemeProvider>
      <div className="shell-glow flex h-screen w-full overflow-hidden bg-background">
        {/* Desktop sidebar — relative container so toggle button positions correctly */}
        <div className="relative hidden md:flex">
          <DesktopSidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed((v) => !v)}
          />
        </div>

        {/* Mobile drawer */}
        <MobileDrawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />

        {/* Main area */}
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <MobileTopBar onMenuOpen={() => setMobileOpen(true)} />
          <MainContent />
        </div>
      </div>
    </ThemeProvider>
  )
}
