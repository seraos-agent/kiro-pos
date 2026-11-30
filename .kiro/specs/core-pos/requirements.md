# Requirements Document

## Introduction

The core-pos feature implements the main cashier screen for KIRO POS. It covers the full data layer (TypeScript types, seed catalog, Zustand stores) and all UI components needed to browse products, build a cart, and proceed to payment on a Next.js 16 App Router application. The feature targets two business presets — F&B (café) and Retail — which share the same screen but differ in catalog content, pricing logic, and order configuration. The screen replaces the existing placeholder in `main-content.tsx` and must render correctly across all three themes (light, dark, kiroween) on both desktop and mobile viewports.

## Glossary

- **POS_Screen**: The main cashier screen rendered when `activeView === "pos"` in `ui-store`.
- **Catalog**: The full set of products available for a given business preset.
- **Product**: A single sellable item with a name, category, base price, optional variants, optional discount, and stock count.
- **Variant**: A named sub-option of a Product (e.g. size "Small / Medium / Large") that overrides the base price.
- **Category**: A named grouping label shared by one or more Products within a preset.
- **Cart**: The in-progress order being assembled by the cashier before payment.
- **Cart_Item**: A single line in the Cart representing one Product (or Variant) with a quantity, an optional note, and an optional manual discount.
- **BusinessPreset**: The operating mode of KIRO POS, either `"fnb"` or `"retail"`, stored in `ui-store`.
- **FnB_Preset**: The F&B / café configuration of BusinessPreset.
- **Retail_Preset**: The Retail / shop configuration of BusinessPreset.
- **OrderType**: The service type for an F&B order: `"dine-in"` or `"takeaway"`.
- **TableNumber**: An integer from 1 to 12 identifying the table for a Dine-In order.
- **PPN**: Indonesian value-added tax at 11%, applied to the cart subtotal after discounts.
- **ServiceCharge**: A 5% surcharge applied to the cart subtotal before PPN in the FnB_Preset only.
- **Catalog_Store**: The Zustand store managing catalog state (products, search, barcode lookup, stock).
- **Cart_Store**: The Zustand store managing cart state (items, discounts, fees, order configuration).
- **UI_Store**: The existing Zustand store (`ui-store.ts`) managing theme, preset, and active view.
- **Seed_Catalog**: The static seed data file (`seed-catalog.ts`) providing 24 initial products (12 F&B + 12 Retail).
- **ProductGrid**: The scrollable grid of Product cards on the left side of the POS_Screen.
- **CartPanel**: The right-side panel showing Cart_Items and Cart_Summary.
- **VariantModal**: The modal dialog shown when a Product with Variants is tapped.
- **CartSummary**: The bottom section of CartPanel showing fee breakdown and the Pay button.
- **FloatingCartBar**: The mobile-only sticky bar at the bottom of the screen showing cart count and total.
- **CartDrawer**: The mobile-only bottom-sheet drawer that slides up to show CartPanel content.
- **CategoryFilter**: The horizontal scrollable chip row for filtering products by Category.
- **SearchBar**: The text input for filtering products by name or scanning a barcode string.

## Requirements

### Requirement 1: Type Definitions

**User Story:** As a developer, I want a single canonical type file, so that all parts of the application share consistent data shapes without duplication.

#### Acceptance Criteria

1. THE POS_Screen SHALL read all product and cart data exclusively from types defined in `src/types/pos.types.ts`.
2. THE `src/types/pos.types.ts` file SHALL export a `Product` interface containing at minimum: `id` (string), `name` (string), `category` (string), `preset` (`"fnb" | "retail"`), `basePrice` (number), `variants` (optional array of `Variant`), `discount` (optional object with `type` (`"percent" | "fixed"`) and `value` (number)), `stock` (number), `icon` (string — a Lucide icon name), `color` (string — a Tailwind background color class).
3. THE `src/types/pos.types.ts` file SHALL export a `Variant` interface containing at minimum: `id` (string), `name` (string), `price` (number).
4. THE `src/types/pos.types.ts` file SHALL export a `CartItem` interface containing at minimum: `productId` (string), `variantId` (optional string), `name` (string), `price` (number), `quantity` (number), `note` (optional string), `manualDiscount` (optional object with `type` (`"percent" | "fixed"`) and `value` (number)).
5. THE `src/types/pos.types.ts` file SHALL export an `OrderConfig` interface containing: `type` (`"dine-in" | "takeaway"`), `tableNumber` (optional number).
6. THE `src/types/pos.types.ts` file SHALL export a `CartTotals` interface containing: `subtotal` (number), `discountTotal` (number), `serviceCharge` (number), `tax` (number), `grandTotal` (number).

---

### Requirement 2: Seed Catalog Data

**User Story:** As a developer, I want pre-populated product data, so that the POS_Screen is functional out of the box without requiring a backend.

#### Acceptance Criteria

1. THE Seed_Catalog SHALL provide exactly 12 F&B products (`preset: "fnb"`) and exactly 12 Retail products (`preset: "retail"`) in `src/lib/seed-catalog.ts`.
2. WHEN the Seed_Catalog is imported, THE Seed_Catalog SHALL export a typed array of `Product` objects named `SEED_CATALOG`.
3. THE Seed_Catalog SHALL include at least 3 distinct categories within the FnB_Preset (e.g. "Minuman", "Makanan", "Snack").
4. THE Seed_Catalog SHALL include at least 3 distinct categories within the Retail_Preset (e.g. "Elektronik", "Aksesoris", "Alat Tulis").
5. THE Seed_Catalog SHALL assign at least 4 F&B products with Variants (each variant carrying an explicit price).
6. THE Seed_Catalog SHALL assign at least 2 Retail products with Variants.
7. THE Seed_Catalog SHALL assign a discount to at least 3 products (mix of percent and fixed types).
8. THE Seed_Catalog SHALL assign each product a unique `id`, a Lucide icon name in the `icon` field, and a Tailwind background color class in the `color` field that remains legible across all three themes.

---

### Requirement 3: Catalog Store

**User Story:** As a cashier, I want to browse, search, and filter products, so that I can quickly find any item in the catalog.

#### Acceptance Criteria

1. THE Catalog_Store SHALL expose the filtered product list derived from the active BusinessPreset at all times.
2. WHEN the BusinessPreset changes in UI_Store, THE Catalog_Store SHALL automatically update its product list to show only products matching the new preset.
3. WHEN the cashier types into SearchBar, THE Catalog_Store SHALL filter the product list to items whose `name` contains the search string (case-insensitive).
4. WHEN a barcode string is submitted via SearchBar, THE Catalog_Store SHALL return the matching Product by exact `id` match.
5. WHEN the cashier selects a Category chip in CategoryFilter, THE Catalog_Store SHALL filter the product list to items whose `category` matches the selected chip.
6. WHEN the cashier clears the Category selection, THE Catalog_Store SHALL return all products for the active preset.
7. WHEN a Cart_Item is added or its quantity is increased, THE Catalog_Store SHALL decrement the `stock` of the corresponding Product by the quantity delta.
8. WHEN a Cart_Item quantity is decreased or the item is removed from the Cart, THE Catalog_Store SHALL restore the `stock` of the corresponding Product by the quantity delta.
9. IF a Product's `stock` reaches 0, THEN THE Catalog_Store SHALL mark the product as out-of-stock, and ProductGrid SHALL render that product card in a disabled state.

---

### Requirement 4: Cart Store

**User Story:** As a cashier, I want to manage an order in a cart, so that I can build, adjust, and total a transaction before payment.

#### Acceptance Criteria

1. WHEN the cashier adds a Product without Variants to the Cart, THE Cart_Store SHALL create a new Cart_Item with `quantity: 1` or increment an existing matching item's quantity.
2. WHEN the cashier adds a Product with Variants, THE Cart_Store SHALL wait for VariantModal confirmation before creating or incrementing a Cart_Item identified by both `productId` and `variantId`.
3. WHEN the cashier increments a Cart_Item's quantity via the stepper, THE Cart_Store SHALL increase that item's `quantity` by 1.
4. WHEN the cashier decrements a Cart_Item's quantity to 0, THE Cart_Store SHALL remove that Cart_Item from the Cart.
5. WHEN the cashier enters a note for a Cart_Item in the FnB_Preset, THE Cart_Store SHALL store the note string on that Cart_Item.
6. WHEN the cashier applies a manual discount to a Cart_Item, THE Cart_Store SHALL store the discount on that Cart_Item and use it when computing that item's effective price.
7. THE Cart_Store SHALL compute `CartTotals` using the following rules in order: (a) `subtotal` = sum of (effective unit price × quantity) for all Cart_Items; (b) `discountTotal` = sum of all product-level and manual discounts already applied to unit prices; (c) `serviceCharge` = 5% of `subtotal` when BusinessPreset is `"fnb"`, otherwise 0; (d) `tax` = 11% of (`subtotal` + `serviceCharge`); (e) `grandTotal` = `subtotal` + `serviceCharge` + `tax`.
8. WHEN the BusinessPreset changes in UI_Store, THE Cart_Store SHALL reset the Cart to an empty state (no items, default OrderConfig).
9. WHILE the BusinessPreset is `"fnb"`, THE Cart_Store SHALL expose `orderConfig` with `type` defaulting to `"dine-in"` and `tableNumber` defaulting to 1.
10. WHEN the cashier changes OrderType to `"takeaway"`, THE Cart_Store SHALL set `orderConfig.type` to `"takeaway"` and clear `tableNumber`.
11. WHEN the cashier selects a table number between 1 and 12, THE Cart_Store SHALL update `orderConfig.tableNumber` to the selected value.
12. IF the cashier attempts to set a `tableNumber` outside the range 1–12, THEN THE Cart_Store SHALL reject the update and retain the previous `tableNumber`.

---

### Requirement 5: POS Layout and Desktop View

**User Story:** As a cashier on desktop, I want a split-panel layout, so that I can see the product catalog and the cart simultaneously without switching screens.

#### Acceptance Criteria

1. WHEN `activeView` is `"pos"`, THE POS_Screen SHALL replace the existing placeholder content in `MainContent` with the full POS layout.
2. THE POS_Screen SHALL render a two-column layout on viewports ≥ 768 px wide: a left panel occupying 65–70% of available width for the product catalog, and a right panel occupying 30–35% for CartPanel.
3. THE POS_Screen SHALL render SearchBar and CategoryFilter above ProductGrid within the left panel.
4. THE ProductGrid SHALL display Product cards in a responsive grid (minimum 2 columns, up to 4 columns depending on available width).
5. THE CartPanel SHALL be fixed in height to the viewport and scroll internally if Cart_Items overflow.
6. WHILE the Cart is empty, THE CartPanel SHALL display an empty-state message indicating no items have been added.
7. THE POS_Screen SHALL apply the active theme's color tokens consistently so that all surfaces, borders, text, and accents match the light, dark, and kiroween theme definitions.

---

### Requirement 6: Product Cards and Category Filter

**User Story:** As a cashier, I want to visually identify and tap products quickly, so that I can add items to the cart with minimal effort.

#### Acceptance Criteria

1. THE ProductGrid SHALL render each Product as a card containing: a colored thumbnail with an icon (no external image), the product name, the effective price (after any product-level discount), and a stock badge when stock ≤ 5.
2. WHEN a Product has an active discount, THE ProductCard SHALL display the original base price struck through alongside the discounted price.
3. WHEN a Product's `stock` is 0, THE ProductCard SHALL render in a visually disabled state (reduced opacity, no tap interaction).
4. WHEN the cashier taps a Product card with no Variants, THE ProductCard SHALL add the Product to the Cart immediately.
5. WHEN the cashier taps a Product card that has Variants, THE ProductCard SHALL open VariantModal instead of adding directly.
6. THE CategoryFilter SHALL render Category names as horizontally scrollable chips above ProductGrid.
7. WHEN the cashier taps a Category chip, THE CategoryFilter SHALL apply the selection visually (active chip style) and trigger Catalog_Store filtering.
8. THE CategoryFilter SHALL include an "Semua" (All) chip as the first option that clears the category filter.
9. THE SearchBar SHALL debounce input by 300 ms before triggering Catalog_Store filtering.

---

### Requirement 7: Variant Modal

**User Story:** As a cashier, I want to select a product variant before adding it to the cart, so that the correct size or option is recorded on the order.

#### Acceptance Criteria

1. THE VariantModal SHALL display the Product name, all available Variant names with their prices, and a confirm button.
2. WHEN the cashier opens VariantModal, THE VariantModal SHALL pre-select the first Variant by default.
3. WHEN the cashier selects a Variant and confirms, THE VariantModal SHALL close and add the Cart_Item using the selected Variant's price.
4. WHEN the cashier dismisses VariantModal without confirming, THE VariantModal SHALL close without modifying the Cart.
5. THE VariantModal SHALL be implemented using the existing `@radix-ui/react-dialog` dependency.

---

### Requirement 8: Cart Panel and Cart Item

**User Story:** As a cashier, I want to review and adjust cart items in real time, so that I can correct quantities and add special instructions before charging the customer.

#### Acceptance Criteria

1. THE CartPanel SHALL render each Cart_Item as a card showing: product name, unit price, quantity stepper (decrement / count / increment), and a subtotal (unit price × quantity).
2. WHILE the BusinessPreset is `"fnb"`, THE CartItem card SHALL render a text input field for the item note below the product name.
3. THE CartItem SHALL allow the cashier to increment or decrement quantity using visible stepper buttons.
4. WHEN the cashier decrements a Cart_Item to quantity 0, THE CartPanel SHALL remove that card from the list.
5. THE CartSummary SHALL display the following rows in order: Subtotal, Service Charge (FnB only), PPN 11%, Grand Total.
6. WHILE the BusinessPreset is `"fnb"`, THE CartSummary SHALL display the OrderType selector (Dine-In / Takeaway) and, when Dine-In is active, a table number selector (1–12).
7. THE CartSummary SHALL update all totals in real time as Cart_Items are added, removed, or modified.
8. THE CartSummary SHALL render a "Bayar" (Pay) button at the bottom of CartPanel.
9. WHEN the cashier taps the "Bayar" button, THE CartSummary SHALL display a toast notification with a placeholder message indicating payment processing is not yet implemented.
10. WHEN the Cart contains at least one item, THE "Bayar" button SHALL be active and tappable.
11. WHILE the Cart is empty, THE "Bayar" button SHALL be visually disabled and non-interactive.

---

### Requirement 9: Mobile Layout

**User Story:** As a cashier on a mobile device, I want an adapted layout, so that I can operate the POS on a small screen without the panels overlapping.

#### Acceptance Criteria

1. THE POS_Screen SHALL render a single-column layout on viewports < 768 px wide, showing only ProductGrid (with SearchBar and CategoryFilter) taking full width.
2. THE FloatingCartBar SHALL be visible at the bottom of the screen on mobile viewports whenever the Cart contains at least one item.
3. THE FloatingCartBar SHALL display the total Cart_Item count and the current `grandTotal`.
4. WHEN the cashier taps FloatingCartBar, THE CartDrawer SHALL slide up from the bottom of the screen showing the full CartPanel content.
5. WHEN the cashier dismisses CartDrawer (by swiping down or tapping the backdrop), THE CartDrawer SHALL close and return focus to ProductGrid.
6. THE CartDrawer SHALL be implemented using the existing `@radix-ui/react-dialog` dependency styled as a bottom sheet.

---

### Requirement 10: Theme and Visual Consistency

**User Story:** As a user, I want the POS screen to look correct in all themes, so that the interface is readable and visually coherent regardless of the active theme.

#### Acceptance Criteria

1. THE POS_Screen SHALL use only CSS custom-property-based color tokens (e.g. `bg-surface`, `text-foreground`, `border-border`, `text-accent`) and SHALL NOT hard-code hex or RGB color values.
2. WHEN the theme changes in UI_Store, THE POS_Screen SHALL reflect the new theme immediately without a page reload.
3. THE product thumbnail SHALL use a solid Tailwind background color class from the product's `color` field combined with a Lucide icon in a contrasting foreground color.
4. THE product thumbnail SHALL remain visually distinct and legible in light, dark, and kiroween themes.
5. THE POS_Screen SHALL not use any external image URLs for product thumbnails.
