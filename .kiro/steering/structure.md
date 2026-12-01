---
inclusion: always
---

# Project Structure Convention

## Root Structure
```
kiro-pos/
├── .kiro/
│   ├── steering/             # Steering docs
│   │   ├── product.md        # Product vision (always)
│   │   ├── tech.md           # Tech stack and code standards (always)
│   │   ├── structure.md      # Folder conventions (always)
│   │   ├── pos-rules.md      # Totals, stock, payment, invoice rules (fileMatch)
│   │   └── chat-safety.md    # Chat approval rules (fileMatch)
│   ├── specs/                # core-pos, chat-copilot, checkout-receipt, shift-reports-settings
│   ├── hooks/                # typecheck-on-save, pos-safety-audit, test-totals-on-save
│   └── settings/mcp.json     # MCP server registration (kiro-pos-tools)
├── apps/                     # The two Skeleton Crew applications
│   ├── cafe-pos/             # /cafe: app.config.ts, catalog.ts, cafe-app.tsx
│   └── retail-pos/           # /retail: app.config.ts, catalog.ts, retail-app.tsx
├── docs/
│   └── ARCHITECTURE.md       # Skeleton diagram, AppConfig contract, third-vertical guide
├── scripts/
│   └── pos-mcp-server.mjs    # Custom MCP server (Node ESM, JSON-RPC over stdio)
├── src/                      # The skeleton: shared engine and UI
│   ├── app/                  # Next.js App Router pages, layouts and the /api/chat route
│   ├── components/
│   │   ├── pos/              # Register UI (product grid, cart, payment, receipts)
│   │   ├── chat/             # Chat-to-POS UI (input, bubbles, Proposal and Result Cards)
│   │   ├── shift/            # Shift and report UI
│   │   ├── settings/         # Settings UI (themes, blueprint card, demo reset)
│   │   ├── layout/           # AppShell, sidebar, main content
│   │   └── ui/               # shadcn/ui generated components (DO NOT edit by hand)
│   ├── lib/                  # Helpers and utilities
│   │   ├── chat/             # Command engine, AI client and executor
│   │   └── hooks/            # Custom hooks
│   ├── store/                # Zustand stores
│   └── types/                # TypeScript types and interfaces
├── public/                   # Static assets
├── components.json           # shadcn/ui configuration
├── vitest.config.mts         # Test runner config
├── vitest.setup.ts           # In-memory localStorage for tests
├── LICENSE
└── package.json
```

## Folder Responsibilities

### `src/app/`
- Only `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx` and `route.ts` handlers.
- No business logic and no large components.
- Routes: `/` (preset switcher), `/cafe`, `/retail`, `/api/chat`.

### `apps/<name>-pos/`
- One folder per application. Each holds `app.config.ts` (an `AppConfig`), `catalog.ts` (seed products) and a thin `<name>-app.tsx` that renders `<AppShell initialPreset="..." />`.
- An app never contains register logic. Behavior differences come from the config.
- Every app must be registered in `src/lib/app-registry.ts` and its catalog merged in `src/lib/seed-catalog.ts`.

### `src/components/pos/`
- Everything for the register interface.
- Examples: `product-grid.tsx`, `cart-panel.tsx`, `payment-modal.tsx`, `receipt-view.tsx`.

### `src/components/chat/`
- Everything for Chat-to-POS.
- Examples: `chat-view.tsx`, `message-bubble.tsx`, `chat-input.tsx`, `proposal-card.tsx`.

### `src/components/ui/`
- **AUTO-GENERATED** by the shadcn/ui CLI. Do not edit by hand.

### `src/lib/`
- Helpers and utilities. File names: `*.utils.ts`, `*.helpers.ts` or `*.builders.ts`.
- UI text constants live in `*-labels.utils.ts` files.
- Custom hooks go in `src/lib/hooks/` as `use-*.ts`.
- `app-registry.ts` is the single place where the skeleton learns which apps exist.

### `src/store/`
- One Zustand store per domain, named `*-store.ts` (for example `cart-store.ts`, `catalog-store.ts`).

### `src/types/`
- All TypeScript interfaces and type definitions, named `*.types.ts`.

### Tests
- Tests sit next to the code they cover and are named `*.test.ts`.
- Run them with `npm test`. Property-based tests use fast-check.

## Naming Convention Summary
| Kind                 | Convention  | Example                             |
|----------------------|-------------|-------------------------------------|
| **File** (all)       | kebab-case  | `product-card.tsx`, `cart-store.ts` |
| Component name (code)| PascalCase  | `export function ProductCard`       |
| Variable and function| camelCase   | `cartItems`, `handleAddItem`        |
| Constant             | UPPER_SNAKE | `MAX_CART_ITEMS`                    |
| Interface / Type     | PascalCase  | `ProductItem`, `CartState`          |

> **Note:** File names are always kebab-case. Component names inside the code stay PascalCase.
> Example: the file `product-card.tsx` contains `export function ProductCard(...)`.
