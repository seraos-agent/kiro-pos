"use client"

import { useEffect, useRef, useState } from "react"
import { ScanBarcode, Search, X } from "lucide-react"
import { useCartStore } from "@/store/cart-store"
import { useCatalogStore } from "@/store/catalog-store"
import { useUiStore } from "@/store/ui-store"
import { getAppConfig } from "@/lib/app-registry"
import { findProductByBarcode } from "@/lib/barcode.utils"
import { SCAN_LABELS } from "@/lib/pos-labels.utils"
import { cn } from "@/lib/utils"

const STATUS_VISIBLE_MS = 2500

interface ScanStatus {
  text: string
  ok: boolean
}

export function SearchBar() {
  const { search, setSearch } = useCatalogStore()
  const preset = useUiStore((s) => s.preset)
  const scanEnabled = getAppConfig(preset).features.barcodeScan
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const statusRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [status, setStatus] = useState<ScanStatus | null>(null)

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      if (statusRef.current) clearTimeout(statusRef.current)
    }
  }, [])

  function showStatus(next: ScanStatus) {
    setStatus(next)
    if (statusRef.current) clearTimeout(statusRef.current)
    statusRef.current = setTimeout(() => setStatus(null), STATUS_VISIBLE_MS)
  }

  function clearInput() {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (inputRef.current) inputRef.current.value = ""
    setSearch("")
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setSearch(value), 300)
  }

  /** Scanners type the code and press Enter. An exact barcode match adds the product. */
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" || !scanEnabled) return
    const code = e.currentTarget.value.trim()
    if (code === "") return
    const product = findProductByBarcode(useCatalogStore.getState().allProducts, preset, code)
    if (!product) {
      // Not a barcode: leave the text as a normal search.
      if (/^\d{8,14}$/.test(code)) showStatus({ text: SCAN_LABELS.notFound(code), ok: false })
      return
    }
    if (product.stock <= 0) {
      showStatus({ text: SCAN_LABELS.soldOut(product.name), ok: false })
      clearInput()
      return
    }
    if (product.variants && product.variants.length > 0) {
      setSearch(product.name)
      showStatus({ text: SCAN_LABELS.pickVariant(product.name), ok: true })
      return
    }
    useCartStore.getState().addItem(product)
    showStatus({ text: SCAN_LABELS.added(product.name), ok: true })
    clearInput()
  }

  return (
    <div className="relative flex flex-col gap-1">
      <div className="relative flex items-center">
        {scanEnabled ? (
          <ScanBarcode
            size={16}
            className="absolute left-3.5 text-muted-foreground pointer-events-none"
          />
        ) : (
          <Search
            size={16}
            className="absolute left-3.5 text-muted-foreground pointer-events-none"
          />
        )}
        <input
          ref={inputRef}
          type="text"
          defaultValue={search}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={scanEnabled ? SCAN_LABELS.placeholderScan : SCAN_LABELS.placeholderSearch}
          className={cn(
            "w-full h-10 pl-10 pr-9 rounded-xl text-sm",
            "bg-surface border border-border",
            "text-foreground placeholder:text-muted-foreground",
            "focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent",
            "transition-colors"
          )}
        />
        {search && (
          <button
            onClick={clearInput}
            className="absolute right-3 text-muted-foreground hover:text-foreground"
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>
      {status && (
        <p
          role="status"
          className={cn(
            "px-1 text-xs tabular-nums",
            status.ok ? "text-accent" : "text-destructive"
          )}
        >
          {status.text}
        </p>
      )}
    </div>
  )
}
