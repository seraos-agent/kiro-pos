---
inclusion: always
---

# Project Structure Convention

## Root Structure
```
kiro-pos/
├── .kiro/
│   └── steering/          # Kiro steering docs (always active)
│       ├── tech.md        # Tech stack & code standards
│       └── structure.md   # Folder structure conventions
├── src/
│   ├── app/               # Next.js App Router pages & layouts
│   ├── components/        # React components
│   │   ├── pos/           # Komponen UI kasir (ProductGrid, Cart, dll)
│   │   ├── chat/          # Komponen Chat-to-POS
│   │   └── ui/            # shadcn/ui generated components (JANGAN edit manual)
│   ├── lib/               # Utilities, helpers, custom hooks
│   ├── store/             # Zustand stores
│   └── types/             # TypeScript type definitions & interfaces
├── public/                # Static assets
├── components.json        # shadcn/ui configuration
├── LICENSE
└── package.json
```

## Folder Responsibilities

### `src/app/`
- Hanya berisi `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`
- Tidak boleh berisi business logic atau komponen besar
- Routing mengikuti struktur folder Next.js App Router

### `src/components/pos/`
- Semua komponen UI yang berhubungan dengan antarmuka kasir
- Contoh: `ProductGrid.tsx`, `CartPanel.tsx`, `OrderSummary.tsx`, `NumPad.tsx`

### `src/components/chat/`
- Semua komponen UI untuk fitur Chat-to-POS
- Contoh: `ChatWindow.tsx`, `MessageBubble.tsx`, `ChatInput.tsx`

### `src/components/ui/`
- **AUTO-GENERATED** oleh shadcn/ui CLI — jangan edit manual
- Komponen dasar: Button, Card, Badge, Input, Dialog, dll

### `src/lib/`
- Helper functions, utilities, dan custom hooks
- Penamaan file: `*.utils.ts`, `*.helpers.ts`, atau `use-*.ts` untuk hooks

### `src/store/`
- Zustand stores per domain
- Penamaan file: `*-store.ts` (contoh: `cart-store.ts`, `product-store.ts`)

### `src/types/`
- Semua TypeScript interfaces dan type definitions
- Penamaan file: `*.types.ts` (contoh: `product.types.ts`, `cart.types.ts`)

## Naming Convention Summary
| Jenis               | Convention   | Contoh                             |
|---------------------|--------------|-------------------------------------|
| **File** (semua)    | kebab-case   | `product-card.tsx`, `cart-store.ts` |
| Nama komponen (kode)| PascalCase   | `export function ProductCard`       |
| Variabel & fungsi   | camelCase    | `cartItems`, `handleAddItem`        |
| Konstanta           | UPPER_SNAKE  | `MAX_CART_ITEMS`                    |
| Interface/Type      | PascalCase   | `ProductItem`, `CartState`          |

> **Catatan:** Nama *file* selalu kebab-case. Nama *komponen di dalam kode* tetap PascalCase.
> Contoh: file `product-card.tsx` berisi `export function ProductCard(...)`.
