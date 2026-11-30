# Design Document

## Overview

The `core-pos` feature builds the main cashier screen for KIRO POS on top of the existing Next.js 16 App Router shell. It introduces a strict data layer (TypeScript types → seed catalog → Zustand stores) and a component tree that renders when `activeView === "pos"` in `ui-store`. Two business presets — F&B and Retail — share the same screen but differ in catalog content, pricing logic, and order configuration. All UI uses Tailwind v4 CSS custom-property tokens and shadcn/ui primitives, ensuring the three themes (light / dark / kiroween) work without code changes.

---

## Architecture

```
AppShell
└── MainContent                     ← replaces placeholder when activeView === "pos"
    └── PosLayout                   (src/components/pos/pos-layout.tsx)
        ├── [left panel — 65-70%]
        │   ├── SearchBar           (src/components/pos/search-bar.tsx)
        │   ├── CategoryFilter      (src/components/pos/category-filter.tsx)
        │   └── ProductGrid         (src/components/pos/product-grid.tsx)
        │       ├── ProductCard     (src/components/pos/product-card.tsx)
        │       └── VariantModal    (src/components/pos/variant-modal.tsx)
        └── [right panel — 30-35%, desktop only]
            └── CartPanel           (src/components/pos/cart-panel.tsx)
                ├── CartItem        (src/components/pos/cart-item.tsx)
                └── CartSummary     (src/components/pos/cart-summary.tsx)

Mobile additions (< 768 px):
├── FloatingCartBar                 (src/components/pos/floating-cart-bar.tsx)
└── CartDrawer                      (src/components/pos/cart-drawer.tsx)
    └── CartPanel (reused)
```

### Data Flow

```
ui-store (preset, theme, activeView)
    │
    ├─► catalog-store               reads SEED_CATALOG, filters by preset / search / category,
    │                               exposes products[], categories[], manages stock
    │
    └─► cart-store                  manages CartItem[], computes CartTotals, holds OrderConfig
            │
            └─► CartSummary         renders computed totals and Pay button
```

Both `catalog-store` and `cart-store` subscribe to `ui-store.preset` via Zustand's `subscribeWithSelector` (or a `useEffect` hook in `PosLayout`) and react to changes automatically.

---

## Components and Interfaces

### `pos-layout.tsx`

**Responsibility:** Top-level orchestrator for the POS screen. Renders the two-column desktop layout and the single-column mobile layout. Subscribes to `ui-store.preset` and triggers store resets on preset change.

**Props:** None (reads from stores directly).

**Layout:**
```tsx
// Desktop ≥768px: two columns
<div className="flex h-full overflow-hidden">
  <div className="flex-1 flex flex-col overflow-hidden">   {/* ~65-70% */}
    <SearchBar />
    <CategoryFilter />
    <ProductGrid />
  </div>
  <aside className="hidden md:flex w-80 lg:w-96 flex-col border-l border-border">
    <CartPanel />
  </aside>
</div>

// Mobile: CartPanel hidden, FloatingCartBar + CartDrawer shown instead
```

---

### `search-bar.tsx`

**Responsibility:** Controlled text input with 300 ms debounce. Calls `catalogStore.setSearch(value)` after the debounce fires.

**Props:**
```ts
// No props — reads/writes catalog-store directly
```

**Key detail:** Uses `useRef` + `setTimeout` for debounce to avoid external dependencies.

---

### `category-filter.tsx`

**Responsibility:** Horizontally scrollable chip row. First chip is always "Semua" (clears filter). Active chip uses `bg-accent text-accent-fg` styling.

**Props:** None.

**Chip data:** Derived from `catalogStore.categories` (distinct category strings for active preset).

---

### `product-grid.tsx`

**Responsibility:** Responsive grid container. Maps `catalogStore.products` to `ProductCard` components.

**Grid classes:** `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 p-3 overflow-y-auto`

---

### `product-card.tsx`

**Responsibility:** Renders a single product. Shows color+icon thumbnail, name, effective price (with strikethrough original if discounted), and stock badge (≤5 stock). Handles tap: direct add or open VariantModal.

**Props:**
```ts
interface ProductCardProps {
  product: Product
}
```

**Thumbnail:** `<div className={cn("rounded-lg flex items-center justify-center", product.color)}>` with the Lucide icon resolved dynamically from `lucide-react`.

**Disabled state:** `opacity-50 pointer-events-none` when `product.stock === 0`.

---

### `variant-modal.tsx`

**Responsibility:** Radix Dialog showing variant options. Pre-selects first variant. On confirm, dispatches to cart-store. On dismiss (overlay click or Escape), does nothing.

**Props:**
```ts
interface VariantModalProps {
  product: Product | null
  open: boolean
  onClose: () => void
}
```

**Implementation:** Uses `@radix-ui/react-dialog` primitives (`Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`).

---

### `cart-panel.tsx`

**Responsibility:** Scrollable list of CartItems plus CartSummary pinned at the bottom. Shows empty-state when cart is empty.

**Props:**
```ts
interface CartPanelProps {
  className?: string   // allows reuse inside CartDrawer
}
```

---

### `cart-item.tsx`

**Responsibility:** Single line in the cart. Shows name, unit price, quantity stepper, line total. In FnB preset, renders a note text input below the name.

**Props:**
```ts
interface CartItemProps {
  item: CartItem
}
```

**Stepper:** decrement button (removes item when reaching 0) / quantity display / increment button.

---

### `cart-summary.tsx`

**Responsibility:** Fee breakdown rows + Pay button + (FnB) OrderType selector and table picker.

**Fee rows:** Subtotal → Service Charge (FnB only) → PPN 11% → Grand Total.

**Pay button:** Calls `toast()` placeholder when cart is non-empty; `disabled` when cart is empty.

**Toast:** Uses a simple DOM-based approach or a lightweight implementation since `sonner` / `react-hot-toast` are not in the existing deps. Acceptable to implement a minimal local toast hook or inline alert for the placeholder.

---

### `floating-cart-bar.tsx`

**Responsibility:** Mobile sticky bar (`fixed bottom-0`). Visible only when cart has ≥1 item. Shows item count badge and grand total. Tapping opens CartDrawer.

**Props:**
```ts
interface FloatingCartBarProps {
  onOpen: () => void
}
```

---

### `cart-drawer.tsx`

**Responsibility:** Radix Dialog configured as a bottom sheet (slide-up animation via `tw-animate-css`). Contains full CartPanel. Dismissible by backdrop click or swipe-down gesture.

**Props:**
```ts
interface CartDrawerProps {
  open: boolean
  onClose: () => void
}
```

---

## Data Models

### `src/types/pos.types.ts`

```ts
export interface Variant {
  id: string
  name: string
  price: number
}

export type DiscountSpec = {
  type: "percent" | "fixed"
  value: number
}

export interface Product {
  id: string
  name: string
  category: string
  preset: "fnb" | "retail"
  basePrice: number
  variants?: Variant[]
  discount?: DiscountSpec
  stock: number
  icon: string          // Lucide icon name, e.g. "Coffee"
  color: string         // Tailwind bg class, e.g. "bg-amber-500"
}

export interface CartItem {
  productId: string
  variantId?: string
  name: string
  price: number         // effective unit price after product-level discount
  quantity: number
  note?: string
  manualDiscount?: DiscountSpec
}

export interface OrderConfig {
  type: "dine-in" | "takeaway"
  tableNumber?: number
}

export interface CartTotals {
  subtotal: number
  discountTotal: number
  serviceCharge: number
  tax: number
  grandTotal: number
}
```

---

## Store Designs

### `catalog-store.ts`

```ts
interface CatalogState {
  products: Product[]          // filtered result shown in ProductGrid
  allProducts: Product[]       // full SEED_CATALOG copy (mutable stock)
  categories: string[]         // distinct categories for active preset
  search: string
  selectedCategory: string | null

  setSearch: (q: string) => void
  setCategory: (cat: string | null) => void
  syncPreset: (preset: "fnb" | "retail") => void   // called on preset change
  decrementStock: (productId: string, qty: number) => void
  restoreStock: (productId: string, qty: number) => void
}
```

**Filtering pipeline** (runs whenever `allProducts`, `search`, `selectedCategory`, or active preset changes):
1. Filter `allProducts` by `preset === activePreset`.
2. If `selectedCategory` is set, further filter by `category === selectedCategory`.
3. If `search` is non-empty, further filter by `name.toLowerCase().includes(search.toLowerCase())` **or** `id === search` (barcode exact match).
4. Derive `categories` from the preset-filtered list (step 1 only).

**Stock mutation** (`decrementStock` / `restoreStock`): mutates `allProducts` in place and re-runs the pipeline.

---

### `cart-store.ts`

```ts
interface CartState {
  items: CartItem[]
  orderConfig: OrderConfig

  addItem: (product: Product, variantId?: string) => void
  removeItem: (productId: string, variantId?: string) => void
  incrementItem: (productId: string, variantId?: string) => void
  decrementItem: (productId: string, variantId?: string) => void
  setNote: (productId: string, variantId: string | undefined, note: string) => void
  setManualDiscount: (productId: string, variantId: string | undefined, discount: DiscountSpec | null) => void
  setOrderType: (type: "dine-in" | "takeaway") => void
  setTableNumber: (n: number) => void
  reset: () => void
  getTotals: (preset: "fnb" | "retail") => CartTotals
}
```

**Key implementation — `getTotals`** (pure selector, no side effects):

```ts
function computeTotals(items: CartItem[], preset: "fnb" | "retail"): CartTotals {
  // effective unit price = price after manualDiscount
  const effectivePrice = (item: CartItem): number => {
    if (!item.manualDiscount) return item.price
    if (item.manualDiscount.type === "percent")
      return item.price * (1 - item.manualDiscount.value / 100)
    return Math.max(0, item.price - item.manualDiscount.value)
  }

  const lineTotal = (item: CartItem) => effectivePrice(item) * item.quantity

  const subtotal = items.reduce((sum, i) => sum + lineTotal(i), 0)
  const discountTotal = items.reduce(
    (sum, i) => sum + (i.price - effectivePrice(i)) * i.quantity, 0
  )
  const serviceCharge = preset === "fnb" ? subtotal * 0.05 : 0
  const tax = (subtotal + serviceCharge) * 0.11
  const grandTotal = subtotal + serviceCharge + tax

  return { subtotal, discountTotal, serviceCharge, tax, grandTotal }
}
```

**Cart item key:** `${productId}::${variantId ?? ""}` — used to identify and deduplicate items.

**`addItem` logic:**
- Compute effective `price` from product `basePrice` + variant override + product-level discount.
- Find existing item by key; if found, increment quantity; else push new CartItem.
- Call `catalogStore.decrementStock(productId, 1)`.

**`decrementItem` / `removeItem`:** when quantity reaches 0, splice the item and call `catalogStore.restoreStock`.

**Preset change reaction:** `PosLayout` calls `cartStore.reset()` and `catalogStore.syncPreset(preset)` inside a `useEffect` triggered by `uiStore.preset`.

---

## Seed Catalog

### `src/lib/seed-catalog.ts`

The file exports `SEED_CATALOG: Product[]` with 24 entries.

**F&B products (12) — categories: Minuman, Makanan, Snack:**

| # | Name | Category | Base Price | Variants | Discount | Icon | Color |
|---|------|----------|-----------|----------|----------|------|-------|
| 1 | Es Kopi Susu | Minuman | 28000 | S/M/L (28k/32k/38k) | — | `Coffee` | `bg-amber-700` |
| 2 | Matcha Latte | Minuman | 32000 | S/M/L (32k/36k/42k) | — | `Leaf` | `bg-green-600` |
| 3 | Teh Tarik | Minuman | 18000 | S/M (18k/22k) | 10% | `Cup` | `bg-orange-500` |
| 4 | Jus Alpukat | Minuman | 22000 | S/M (22k/28k) | — | `Apple` | `bg-green-700` |
| 5 | Nasi Goreng | Makanan | 35000 | — | — | `UtensilsCrossed` | `bg-yellow-600` |
| 6 | Mie Ayam | Makanan | 30000 | — | 5000 fixed | `Soup` | `bg-red-500` |
| 7 | Roti Bakar | Makanan | 20000 | — | — | `Sandwich` | `bg-amber-400` |
| 8 | Kentang Goreng | Snack | 18000 | — | — | `Flame` | `bg-yellow-500` |
| 9 | Pisang Goreng | Snack | 15000 | — | — | `Banana` | `bg-yellow-400` |
| 10 | Cireng | Snack | 12000 | — | — | `Circle` | `bg-orange-400` |
| 11 | Es Teh Manis | Minuman | 10000 | — | — | `GlassWater` | `bg-teal-500` |
| 12 | Americano | Minuman | 25000 | S/M/L (25k/28k/33k) | — | `Coffee` | `bg-zinc-700` |

**Retail products (12) — categories: Elektronik, Aksesoris, Alat Tulis:**

| # | Name | Category | Base Price | Variants | Discount | Icon | Color |
|---|------|----------|-----------|----------|----------|------|-------|
| 1 | Earphone Basic | Elektronik | 85000 | — | — | `Headphones` | `bg-slate-600` |
| 2 | Power Bank 10K | Elektronik | 150000 | — | 15% | `Battery` | `bg-blue-600` |
| 3 | USB-C Cable | Elektronik | 45000 | 1m/2m (45k/65k) | — | `Cable` | `bg-gray-600` |
| 4 | Wireless Mouse | Elektronik | 120000 | — | — | `Mouse` | `bg-indigo-600` |
| 5 | Phone Stand | Aksesoris | 55000 | — | — | `Smartphone` | `bg-violet-500` |
| 6 | Laptop Sleeve 13" | Aksesoris | 95000 | 13"/15" (95k/115k) | — | `Package` | `bg-pink-600` |
| 7 | Tote Bag | Aksesoris | 65000 | — | 10000 fixed | `ShoppingBag` | `bg-rose-500` |
| 8 | Screen Cleaner | Aksesoris | 25000 | — | — | `Sparkles` | `bg-cyan-500` |
| 9 | Pulpen Pilot G2 | Alat Tulis | 15000 | — | — | `Pen` | `bg-blue-400` |
| 10 | Stabilo Boss | Alat Tulis | 12000 | — | — | `Highlighter` | `bg-yellow-300` |
| 11 | Buku A5 | Alat Tulis | 20000 | — | — | `BookOpen` | `bg-emerald-500` |
| 12 | Sticky Notes | Alat Tulis | 18000 | — | — | `StickyNote` | `bg-lime-500` |

> **Icon resolution:** At runtime, icons are resolved from `lucide-react` by name using a lookup map:
> ```ts
> import { Coffee, Leaf, ... } from "lucide-react"
> const ICON_MAP: Record<string, LucideIcon> = { Coffee, Leaf, ... }
> ```
> This avoids dynamic imports while remaining tree-shakable.

---

## Integration with `main-content.tsx`

`MainContent` is modified to conditionally render `PosLayout` when `activeView === "pos"`:

```tsx
// main-content.tsx (modified)
import { PosLayout } from "@/components/pos/pos-layout"

export function MainContent() {
  const { activeView, preset, theme } = useUiStore()

  if (activeView === "pos") {
    return (
      <main className="flex-1 overflow-hidden">
        <PosLayout />
      </main>
    )
  }

  // ... existing placeholder JSX for other views
}
```

---

## Mobile Implementation Details

### FloatingCartBar + CartDrawer coordination

`PosLayout` manages a single `drawerOpen` boolean state. It renders:
- `<FloatingCartBar onOpen={() => setDrawerOpen(true)} />` (always mounted on mobile, visibility controlled by cart item count)
- `<CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />`

### CartDrawer bottom-sheet styling

```tsx
// DialogContent override for bottom sheet
<DialogContent className="
  fixed bottom-0 left-0 right-0
  h-[85vh] rounded-t-2xl
  data-[state=open]:animate-slide-in-from-bottom
  data-[state=closed]:animate-slide-out-to-bottom
  p-0
">
```

The `animate-slide-in-from-bottom` / `animate-slide-out-to-bottom` utilities are available via `tw-animate-css`.

---

## Toast Placeholder

Since `sonner` is not installed, the Pay button uses the browser's built-in notification or a minimal local implementation:

```tsx
// Option A: browser alert (simplest)
onClick={() => alert("Pembayaran belum tersedia di tahap ini.")}

// Option B: local toast state in CartSummary
const [toast, setToast] = useState<string | null>(null)
// renders a fixed banner that auto-dismisses after 3s
```

Option B is preferred for visual consistency with the themes.

---

## Error Handling

| Scenario | Behavior |
|---|---|
| `tableNumber` out of range 1–12 | `setTableNumber` is a no-op; previous value retained |
| Product stock at 0 | Card is `pointer-events-none`; `addItem` guard check prevents negative stock |
| Variant modal dismissed | No cart mutation; modal state reset |
| Preset change with items in cart | `reset()` clears cart; `syncPreset()` reloads catalog |
| Icon name not in `ICON_MAP` | Falls back to `ShoppingCart` as default icon |

---

## File Structure

```
src/
├── types/
│   └── pos.types.ts
├── lib/
│   └── seed-catalog.ts
├── store/
│   ├── ui-store.ts         (existing — no changes)
│   ├── catalog-store.ts    (new)
│   └── cart-store.ts       (new)
└── components/
    ├── layout/
    │   └── main-content.tsx  (modified)
    └── pos/
        ├── pos-layout.tsx
        ├── search-bar.tsx
        ├── category-filter.tsx
        ├── product-grid.tsx
        ├── product-card.tsx
        ├── variant-modal.tsx
        ├── cart-panel.tsx
        ├── cart-item.tsx
        ├── cart-summary.tsx
        ├── floating-cart-bar.tsx
        └── cart-drawer.tsx
```

---

## Testing Strategy

**Unit tests** cover specific examples and edge conditions:
- Seed catalog structural assertions (12 F&B + 12 Retail products, category counts, variant counts, discount counts).
- Cart store state transitions: preset change resets cart, takeaway clears tableNumber, decrement to 0 removes item.
- Variant modal: confirm adds the correct item, dismiss leaves cart unchanged.
- CartSummary: Pay button disabled when cart is empty, enabled when non-empty.
- Empty-state rendering in CartPanel.
- Product card disabled state when stock is 0.

**Property-based tests** (minimum 100 iterations each) cover universal invariants:
- Catalog filtering isolation, containment, and exactness (Properties 1–3).
- Stock round-trip (Property 4).
- Cart item quantity accumulation (Property 5).
- CartTotals formula correctness across arbitrary item lists and both presets (Property 6).
- Manual discount effective price for both discount types (Property 7).
- Table number range validation (Property 8).
- Note persistence for arbitrary string inputs (Property 9).
- Seed catalog id uniqueness across all entries (Property 10).

Both test types are complementary. Property tests handle broad input coverage; unit tests pin specific behaviors and edge cases.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Catalog preset isolation

*For any* business preset value, every product returned by `catalogStore.products` must have `preset` equal to the active preset. No product from a different preset may appear in the filtered list.

**Validates: Requirements 3.1, 3.2**

---

### Property 2: Search filter containment

*For any* non-empty search string `q`, every product in `catalogStore.products` must have a `name` that contains `q` case-insensitively, or an `id` that equals `q` exactly.

**Validates: Requirements 3.3, 3.4**

---

### Property 3: Category filter exactness

*For any* selected category string `c`, every product in `catalogStore.products` must have `category === c`. Setting category to `null` must return the full preset list (same as Property 1).

**Validates: Requirements 3.5, 3.6**

---

### Property 4: Stock round-trip

*For any* product with initial stock `s` and any quantity delta `d` where `d ≤ s`, decrementing stock by `d` then restoring stock by `d` must leave the product's `stock` equal to `s`.

**Validates: Requirements 3.7, 3.8**

---

### Property 5: Cart item quantity accumulation

*For any* product without variants added `n` times consecutively, the resulting `CartItem` must have `quantity === n`.

**Validates: Requirements 4.1, 4.3**

---

### Property 6: CartTotals formula correctness

*For any* list of cart items and any business preset, the values in `computeTotals(items, preset)` must satisfy all of the following simultaneously:
- `subtotal === Σ(effectivePrice(i) × i.quantity)`
- `serviceCharge === (preset === "fnb" ? subtotal × 0.05 : 0)`
- `tax === (subtotal + serviceCharge) × 0.11`
- `grandTotal === subtotal + serviceCharge + tax`

**Validates: Requirements 4.7**

---

### Property 7: Manual discount effective price

*For any* cart item with base price `p` and any manual discount of type `"percent"` with value `v`, the effective price must equal `p × (1 - v/100)`. *For any* manual discount of type `"fixed"` with value `v`, the effective price must equal `max(0, p - v)`.

**Validates: Requirements 4.6**

---

### Property 8: Table number validation

*For any* integer `n` in [1, 12], calling `setTableNumber(n)` must result in `orderConfig.tableNumber === n`. *For any* integer outside [1, 12], `orderConfig.tableNumber` must remain unchanged.

**Validates: Requirements 4.11, 4.12**

---

### Property 9: Note persistence

*For any* string `s` applied as a note to any cart item in FnB mode, the item's `note` field must equal `s` after the operation.

**Validates: Requirements 4.5**

---

### Property 10: Seed catalog id uniqueness

*For any* two distinct entries `a` and `b` in `SEED_CATALOG`, `a.id !== b.id`. Every entry must also have a non-empty `icon` string and a non-empty `color` string.

**Validates: Requirements 2.8**
