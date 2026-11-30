"use client"

import { useRef } from "react"
import { Search, X } from "lucide-react"
import { useCatalogStore } from "@/store/catalog-store"
import { cn } from "@/lib/utils"

export function SearchBar() {
  const { search, setSearch } = useCatalogStore()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setSearch(value), 300)
  }

  function handleClear() {
    setSearch("")
    if (debounceRef.current) clearTimeout(debounceRef.current)
  }

  return (
    <div className="relative flex items-center">
      <Search
        size={16}
        className="absolute left-3.5 text-muted-foreground pointer-events-none"
      />
      <input
        type="text"
        defaultValue={search}
        onChange={handleChange}
        placeholder="Search products or scan barcode…"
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
          onClick={handleClear}
          className="absolute right-3 text-muted-foreground hover:text-foreground"
          aria-label="Clear search"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}
