---
inclusion: always
---

# Tech Stack & Code Standards

## Official Tech Stack
- **Framework:** Next.js (App Router) — semua routing menggunakan `src/app/`
- **Language:** TypeScript dengan `strict: true` — WAJIB untuk semua file `.ts` dan `.tsx`
- **Styling:** Tailwind CSS v4 + shadcn/ui (base color: Zinc, style: new-york)
- **Icons:** lucide-react
- **State Management:** Zustand (lightweight, no Redux)

## Clean Code Rules
- Gunakan **named exports** untuk semua komponen kecuali file `page.tsx` dan `layout.tsx`
- Penamaan komponen: **PascalCase** (contoh: `ProductCard`, `CartItem`)
- Penamaan file: **kebab-case** (contoh: `product-card.tsx`, `cart-store.ts`)
- Penamaan variabel & fungsi: **camelCase**
- Satu komponen per file
- Pisahkan logic dari UI: gunakan custom hooks di `src/lib/hooks/` jika logic kompleks

## Strict Prohibitions
- ❌ DILARANG menggunakan tipe `any` — gunakan `unknown` atau definisikan tipe eksplisit
- ❌ DILARANG menggunakan `// @ts-ignore` atau `// @ts-nocheck`
- ❌ DILARANG inline style (gunakan Tailwind class)
- ❌ DILARANG edit manual file di `src/components/ui/` — selalu gunakan shadcn/ui CLI
- ❌ DILARANG hardcode string label UI — siapkan untuk i18n sejak awal (gunakan konstanta)

## Component Pattern
```tsx
// ✅ Benar
export function ProductCard({ name, price }: ProductCardProps) {
  return <div>...</div>
}

// ❌ Salah
export default function ({ name, price }: any) {
  return <div>...</div>
}
```

## Zustand Store Pattern
- Satu store per domain (contoh: `cart-store.ts`, `product-store.ts`)
- Letakkan semua store di `src/store/`
- Gunakan TypeScript interface untuk mendefinisikan state dan actions

```ts
// ✅ Contoh store yang benar
import { create } from "zustand"

interface CartState {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (id: string) => void
  clearCart: () => void
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
  removeItem: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
  clearCart: () => set({ items: [] }),
}))
```
