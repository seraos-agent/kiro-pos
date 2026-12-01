# Skeleton Crew architecture

KIRO POS is one skeleton and two apps. The skeleton knows nothing about cafés or shops. Each app describes itself with a config object, a catalog and a thin entry component.

```mermaid
flowchart TB
  subgraph Apps["apps/ (the two applications)"]
    Cafe["cafe-pos<br/>config + catalog + CafeApp"]
    Retail["retail-pos<br/>config + catalog + RetailApp"]
  end

  Registry["src/lib/app-registry.ts<br/>APP_CONFIGS: Record&lt;Preset, AppConfig&gt;"]

  subgraph Skeleton["src/ (the skeleton)"]
    Totals["computeTotals<br/>reads rates from AppConfig"]
    Stores["Zustand stores<br/>cart, catalog, held bills,<br/>transactions, shift, chat"]
    UI["POS UI<br/>reads AppConfig.features"]
    Chat["Kiro Chat<br/>command engine + Proposal Cards"]
    MCP["scripts/pos-mcp-server.mjs"]
  end

  Cafe --> Registry
  Retail --> Registry
  Registry --> Totals
  Registry --> UI
  Totals --> Stores
  Stores --> UI
  Stores --> Chat
  Registry -.-> MCP
```

## The contract: `AppConfig`

Defined in `src/types/app-config.types.ts`.

| Field | Used by | Café | Retail |
|---|---|---|---|
| `serviceChargeRate` | `computeTotals`, the cart summary line, the receipt service row | 0.05 | 0 |
| `taxRate` | `computeTotals` | 0.10 | 0.10 |
| `features.tables` | order type and table picker, held bills, receipt order type, chat table and hold commands | on | off |
| `features.kitchenTicket` | line notes (cart and chat) and the kitchen ticket tab | on | off |
| `features.barcodeScan` | barcode scan field in the search bar | off | on |
| `activeModules` | Skeleton Crew Blueprint card | Dine-In, Table, Kitchen Ticket | Barcode, SKU, Fast Checkout |

The skeleton never asks "is this the café?". It asks the config. Two property tests (`src/lib/app-registry.test.ts`) enforce this: totals must follow the configured rates for every registered app, and every registered app must ship a seed catalog.

## What the skeleton gives every app for free

Cart and stock rules, discounts (line and order), split payment, receipts, held bills, shifts and cash movements, sales reports, supervisor void, themes, Kiro Chat with approval cards, and the MCP tools.

## What an app provides

1. `app.config.ts`: the `AppConfig` above.
2. `catalog.ts`: seed products for its preset. Retail products carry EAN-13 barcodes.
3. `<name>-app.tsx`: renders `<AppShell initialPreset="..." />`.
4. A route file in `src/app/<name>/page.tsx`.

## Add a third vertical (for example a pharmacy)

1. Add `"pharmacy"` to `BusinessPreset` in `src/store/ui-store.ts`. The compiler then fails on `APP_CONFIGS` until step 3 is done.
2. Create `apps/pharmacy-pos/` with `app.config.ts`, `catalog.ts` and `pharmacy-app.tsx`.
3. Register the config in `src/lib/app-registry.ts` and merge the catalog in `src/lib/seed-catalog.ts`.
4. Add `src/app/pharmacy/page.tsx`.
5. Add the preset to `scripts/pos-mcp-server.mjs`.

Rates, feature switches and the blueprint card come from the config, so no cart, checkout, shift or chat code changes.
