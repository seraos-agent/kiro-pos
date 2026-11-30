"use client"

import { useCatalogStore } from "@/store/catalog-store"
import { cn } from "@/lib/utils"

export function CategoryFilter() {
  const { categories, selectedCategory, setCategory } = useCatalogStore()

  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-none">
      <button
        onClick={() => setCategory(null)}
        className={cn(
          "shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors",
          selectedCategory === null
            ? "bg-accent text-accent-fg"
            : "bg-surface-alt border border-border text-muted-foreground hover:text-foreground"
        )}
      >
        All
      </button>
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => setCategory(cat)}
          className={cn(
            "shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors",
            selectedCategory === cat
              ? "bg-accent text-accent-fg"
              : "bg-surface-alt border border-border text-muted-foreground hover:text-foreground"
          )}
        >
          {cat}
        </button>
      ))}
    </div>
  )
}
