# Implementation Plan: core-pos

## Overview

Build the main cashier screen for KIRO POS using Next.js 16 App Router, TypeScript, Zustand, and Tailwind v4. The implementation follows a bottom-up order: types → seed data → stores → UI components → mobile additions → integration wiring.

## Tasks

- [x] 1. Define TypeScript types in `src/types/pos.types.ts`
  - Export `Variant`, `DiscountSpec`, `Product`, `CartItem`, `OrderConfig`, and `CartTotals` interfaces exactly as specified in the design
  - Ensure `Product.icon` is `string` (Lucide icon name) and `Product.color` is `string` (Tailwind bg class)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 2. Create seed catalog in `src/lib/seed-catalog.ts`
  - [x] 2.1 Implement `SEED_CATALOG` array with all 24 products (12 F&B + 12 Retail)
    - Follow the exact product table from the design for F&B (categories: Minuman, Makanan, Snack) and Retail (categories: Elektronik, Aksesoris, Alat Tulis)
    - Assign unique `id` per product, Lucide icon name in `icon`, and Tailwind bg class in `color`
    - Assign variants to ≥4 F&B products and ≥2 Retail products; assign discounts (percent and fixed) to ≥3 products
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

  - [ ]* 2.2 Write property test for seed catalog id uniqueness
    - **Property 10: Seed catalog id uniqueness**
    - **Validates: Requirements 2.8**

- [x] 3. Implement `catalog-store.ts` in `src/store/`
  - [x] 3.1 Create Zustand store with `CatalogState` interface: `products`, `allProducts`, `categories`, `search`, `selectedCategory`, and all action methods
    - Implement `syncPreset` to reload products for the new preset and clear search/category
    - Implement the four-step filtering pipeline (preset → category → search → barcode exact match)
    - Derive `categories` from the preset-filtered list only
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 3.2 Implement stock mutation methods `decrementStock` and `restoreStock`
    - Mutate `allProducts` in place and re-run the filtering pipeline
    - Guard against negative stock in `decrementStock`
    - _Requirements: 3.7, 3.8, 3.9_

  - [ ]* 3.3 Write property test for catalog preset isolation
    - **Property 1: Catalog preset isolation**
    - **Validates: Requirements 3.1, 3.2**

  - [ ]* 3.4 Write property test for search filter containment
    - **Property 2: Search filter containment**
    - **Validates: Requirements 3.3, 3.4**

  - [ ]* 3.5 Write property test for category filter exactness
    - **Property 3: Category filter exactness**
    - **Validates: Requirements 3.5, 3.6**

  - [x]* 3.6 Write property test for stock round-trip
    - Covered by `src/store/stock-flow.test.ts` (random add, remove, hold, discard and checkout sequences keep `stock + cart + held + sold` constant).
    - **Property 4: Stock round-trip**
    - **Validates: Requirements 3.7, 3.8**

- [ ] 4. Implement `cart-store.ts` in `src/store/`
  - [ ] 4.1 Create Zustand store with `CartState` interface: `items`, `orderConfig`, and all action methods
    - Open: `setManualDiscount` is not implemented. Everything else in this task is done.
    - Implement `addItem` with cart key `${productId}::${variantId ?? ""}`, effective price computation (basePrice + variant + product discount), and call `catalogStore.decrementStock`
    - Implement `decrementItem` / `removeItem` with stock restoration on removal
    - Implement `incrementItem`, `setNote`, `setManualDiscount`, `setOrderType`, `setTableNumber` (reject values outside 1–12), `reset`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.8, 4.9, 4.10, 4.11, 4.12_

  - [x] 4.2 Implement `getTotals` pure selector using `computeTotals`
    - Apply `effectivePrice` (manualDiscount percent/fixed), compute subtotal, discountTotal, serviceCharge (5% FnB only), tax (11%), grandTotal
    - _Requirements: 4.7_

  - [x]* 4.3 Write property test for CartTotals formula correctness
    - Covered by `src/store/cart-totals.test.ts` and `src/lib/app-registry.test.ts`.
    - **Property 6: CartTotals formula correctness**
    - **Validates: Requirements 4.7**

  - [ ]* 4.4 Write property test for manual discount effective price
    - **Property 7: Manual discount effective price**
    - **Validates: Requirements 4.6**

  - [ ]* 4.5 Write property test for cart item quantity accumulation
    - **Property 5: Cart item quantity accumulation**
    - **Validates: Requirements 4.1, 4.3**

  - [ ]* 4.6 Write property test for table number validation
    - **Property 8: Table number validation**
    - **Validates: Requirements 4.11, 4.12**

  - [ ]* 4.7 Write property test for note persistence
    - **Property 9: Note persistence**
    - **Validates: Requirements 4.5**

- [x] 5. Checkpoint — Ensure all store and data layer tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Build product browsing components
  - [x] 6.1 Create `src/components/pos/search-bar.tsx`
    - Controlled text input with 300 ms debounce using `useRef` + `setTimeout`
    - Calls `catalogStore.setSearch(value)` after debounce fires
    - _Requirements: 6.9_

  - [x] 6.2 Create `src/components/pos/category-filter.tsx`
    - Horizontally scrollable chip row; first chip is always "Semua" (clears filter)
    - Derives chip labels from `catalogStore.categories`
    - Active chip uses `bg-accent text-accent-fg` styling
    - _Requirements: 6.6, 6.7, 6.8_

  - [x] 6.3 Create `src/components/pos/product-card.tsx`
    - Build `ICON_MAP` lookup from `lucide-react`; fall back to `ShoppingCart` for unknown icon names
    - Render color+icon thumbnail, name, effective price (strikethrough original when discounted), stock badge when stock ≤ 5
    - Apply `opacity-50 pointer-events-none` when `product.stock === 0`
    - On tap: add directly to cart if no variants, open VariantModal if variants exist
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 10.3, 10.4, 10.5_

  - [x] 6.4 Create `src/components/pos/variant-modal.tsx`
    - Use `@radix-ui/react-dialog` primitives (`Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`)
    - Pre-select first variant; on confirm dispatch to cart-store; on dismiss do nothing
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 6.5 Create `src/components/pos/product-grid.tsx`
    - Responsive grid: `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 p-3 overflow-y-auto`
    - Maps `catalogStore.products` to `ProductCard`; passes open/close callbacks for VariantModal
    - _Requirements: 5.4_

  - [ ]* 6.6 Write unit tests for product browsing components
    - Test disabled state when stock is 0, strikethrough price when discounted, stock badge at ≤5 stock
    - Test variant modal confirm adds correct item, dismiss leaves cart unchanged
    - _Requirements: 6.1, 6.2, 6.3, 7.3, 7.4_

- [x] 7. Build cart panel components
  - [x] 7.1 Create `src/components/pos/cart-item.tsx`
    - Show product name, unit price, quantity stepper (decrement/count/increment), line total
    - Render note text input below name when BusinessPreset is `"fnb"`
    - Decrement to 0 removes item from cart
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [x] 7.2 Create `src/components/pos/cart-summary.tsx`
    - Display fee rows in order: Subtotal → Service Charge (FnB only) → PPN 11% → Grand Total
    - Render OrderType selector (Dine-In / Takeaway) and table number selector (1–12) when FnB preset is active and Dine-In is selected
    - Render "Bayar" button: active when cart has ≥1 item, `disabled` when empty
    - On Pay click (non-empty cart): show local toast state with auto-dismiss after 3 s
    - _Requirements: 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11_

  - [x] 7.3 Create `src/components/pos/cart-panel.tsx`
    - Scrollable list of `CartItem` components plus pinned `CartSummary` at the bottom
    - Accept optional `className` prop for reuse inside `CartDrawer`
    - Display empty-state message when cart is empty
    - _Requirements: 5.5, 5.6_

  - [ ]* 7.4 Write unit tests for cart panel components
    - Test Pay button disabled when cart is empty, enabled when non-empty
    - Test empty-state rendering in CartPanel
    - Test CartSummary shows Service Charge row only in FnB preset
    - Test totals update in real time as items change
    - _Requirements: 8.7, 8.10, 8.11, 5.6_

- [ ] 8. Checkpoint — Ensure all component tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Build top-level layout and mobile components
  - [x] 9.1 Create `src/components/pos/pos-layout.tsx`
    - Render two-column desktop layout (left panel 65-70%, right `CartPanel` aside hidden on mobile)
    - Manage `drawerOpen` boolean state; render `FloatingCartBar` and `CartDrawer`
    - Subscribe to `uiStore.preset` via `useEffect`; call `cartStore.reset()` and `catalogStore.syncPreset(preset)` on preset change
    - _Requirements: 5.1, 5.2, 5.3, 5.7, 4.8, 3.2_

  - [x] 9.2 Create `src/components/pos/floating-cart-bar.tsx`
    - Fixed bottom bar visible only when cart has ≥1 item (mobile viewports)
    - Display cart item count badge and current `grandTotal`
    - Call `onOpen` callback on tap
    - _Requirements: 9.2, 9.3, 9.4_

  - [x] 9.3 Create `src/components/pos/cart-drawer.tsx`
    - Use `@radix-ui/react-dialog` styled as a bottom sheet (`fixed bottom-0 left-0 right-0 h-[85vh] rounded-t-2xl`)
    - Apply `animate-slide-in-from-bottom` / `animate-slide-out-to-bottom` via `tw-animate-css`
    - Render full `CartPanel`; dismissible by backdrop click or Escape
    - _Requirements: 9.4, 9.5, 9.6_

  - [x] 9.4 Modify `src/components/layout/main-content.tsx` to conditionally render `PosLayout` when `activeView === "pos"`
    - Import `PosLayout` and wrap it in `<main className="flex-1 overflow-hidden">`
    - Keep existing placeholder JSX for other views unchanged
    - _Requirements: 5.1_

  - [ ]* 9.5 Write unit tests for layout and mobile components
    - Test single-column layout on mobile viewport (< 768 px)
    - Test FloatingCartBar hidden when cart is empty, visible when non-empty
    - Test CartDrawer opens on FloatingCartBar tap and closes on backdrop click
    - _Requirements: 9.1, 9.2, 9.4, 9.5_

- [ ] 10. Final checkpoint — Ensure all tests pass and integration is complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests require a property-based testing library (e.g. `fast-check`); install it if not already in `package.json`
- The design specifies Option B (local toast state) for the Pay button placeholder — use that over `alert()`
- Icon resolution uses a static `ICON_MAP` to remain tree-shakable; unknown icon names fall back to `ShoppingCart`
- Checkpoints ensure incremental validation of data layer before UI, and UI before final integration
- Status note: later specs and the Kiroween 2026 work changed some details. The UI is English (chip "All", button "Charge"), categories are English, service charge (5%) and tax (10%) come from each app's `AppConfig` instead of the 11% PPN in task 4.2, and the register checkout opens the payment modal from `checkout-receipt`. Task 4.1 stays open because `setManualDiscount` was never added: `computeTotals` honors `CartItem.manualDiscount`, but no UI or store action sets it. Optional test tasks stay unchecked unless a test in `src/**/*.test.ts` covers them.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "3.1"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["3.3", "3.4", "3.5", "3.6", "4.1"] },
    { "id": 5, "tasks": ["4.2"] },
    { "id": 6, "tasks": ["4.3", "4.4", "4.5", "4.6", "4.7"] },
    { "id": 7, "tasks": ["5"] },
    { "id": 8, "tasks": ["6.1", "6.2", "6.3"] },
    { "id": 9, "tasks": ["6.4", "6.5"] },
    { "id": 10, "tasks": ["6.6"] },
    { "id": 11, "tasks": ["7.1", "7.2"] },
    { "id": 12, "tasks": ["7.3"] },
    { "id": 13, "tasks": ["7.4"] },
    { "id": 14, "tasks": ["8"] },
    { "id": 15, "tasks": ["9.1", "9.2", "9.3"] },
    { "id": 16, "tasks": ["9.4"] },
    { "id": 17, "tasks": ["9.5"] },
    { "id": 18, "tasks": ["10"] }
  ]
}
```
