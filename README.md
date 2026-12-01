![KIRO POS](public/kiro-pos-logo.jpg)

# KIRO POS

## Live Demo

- **Main App:** [https://kiro-pos-6ezd.vercel.app/](https://kiro-pos-6ezd.vercel.app/)
- **App 1, KIRO Café & F&B:** [https://kiro-pos-6ezd.vercel.app/cafe](https://kiro-pos-6ezd.vercel.app/cafe)
- **App 2, KIRO Retail Store:** [https://kiro-pos-6ezd.vercel.app/retail](https://kiro-pos-6ezd.vercel.app/retail)

---

**Conversational Adaptive POS Core** · Kiroween 2026 · Category: **Skeleton Crew**

KIRO POS is a web point-of-sale built around one lean core engine. The same engine, cart math, stock rules, checkout, shift reports and Kiro Chat power two independent apps: a café (`/cafe`) and a retail store (`/retail`). Cashiers can work through the usual POS screen or type commands in plain English to the Kiro Chat (use **Ask Kiro** on the POS screen for a quick drawer). Sensitive actions never run from chat alone. They wait for explicit approval on a **Proposal Card**.

Built with Next.js (App Router), TypeScript (`strict`), Tailwind CSS v4, shadcn/ui and Zustand. Currency is USD and the UI language is English.

---

## Skeleton Crew Architecture

One core engine, many verticals. A preset (`fnb` or `retail`) only selects which modules are switched on and which pricing rules apply. Nothing in the core is forked.

| | `/cafe` KIRO Café & F&B | `/retail` KIRO Retail Store |
|---|---|---|
| Preset | `fnb` | `retail` |
| Active modules | Dine-In, Table, Kitchen Ticket | Barcode, SKU, Fast Checkout |
| Service charge | 5% of discounted net | None |
| Tax | 10% of (discounted net + service charge) | 10% of discounted net |
| Kitchen ticket | Yes | Never |
| Seed catalog | 12 products (Coffee, Non-Coffee, Food, Pastry) | 12 products (Beverages, Snacks, Accessories, Daily Needs) |
| Shared with the other app | Cart, stock, discounts, split payment, receipts, shifts, reports, Kiro Chat, themes | Same |

Totals always follow one order: item discounts, then order discount, then service charge, then tax. Every amount is rounded half-up to 2 decimals.

### Folder structure

The two apps are separate folders at the repo root. Each one holds its own entry component, config and catalog. The shared engine stays in `src/`.

```
kiro-pos/
├── apps/
│   ├── cafe-pos/          # App 1: KIRO Café & F&B  (/cafe)
│   │   ├── README.md
│   │   ├── cafe-app.tsx   # <CafeApp /> -> <AppShell initialPreset="fnb" />
│   │   ├── app.config.ts  # store name, route, service 5%, tax 10%, modules
│   │   └── catalog.ts     # CAFE_CATALOG (12 products)
│   └── retail-pos/        # App 2: KIRO Retail Store  (/retail)
│       ├── README.md
│       ├── retail-app.tsx # <RetailApp /> -> <AppShell initialPreset="retail" />
│       ├── app.config.ts  # store name, route, service 0%, tax 10%, modules
│       └── catalog.ts     # RETAIL_CATALOG (12 products)
├── src/
│   ├── app/               # routes: /, /cafe, /retail (thin pages that render the apps above)
│   ├── components/        # shared UI: pos, chat, shift, settings, layout
│   ├── lib/               # shared engine helpers; seed-catalog.ts merges both catalogs
│   ├── store/             # Zustand stores (cart, catalog, shift, chat)
│   └── types/
├── scripts/pos-mcp-server.mjs
└── .kiro/                 # steering, specs, hooks, MCP config
```

### Add a third vertical (for example Pharmacy or Salon)

1. Extend the `Preset` type (`src/types/intent.types.ts` and `BusinessPreset` in `src/store/ui-store.ts`) with the new id, such as `"pharmacy"`.
2. Add its rules next to the existing ones: service charge and tax in `computeTotals` (`src/store/cart-store.ts`) and the store name constant.
3. Create `apps/pharmacy-pos/` with a `catalog.ts` (products with `preset: "pharmacy"`), an `app.config.ts` and a `pharmacy-app.tsx`, then merge its catalog in `src/lib/seed-catalog.ts`.
4. Define its module list beside `CAFE_MODULES` and `RETAIL_MODULES` in `src/lib/shift-labels.utils.ts`, and show it in the Skeleton Crew Blueprint card.
5. Add a route folder `src/app/pharmacy/page.tsx` that renders `<PharmacyApp />`.
6. Update `scripts/pos-mcp-server.mjs` (preset list and `CATALOG_SOURCES`) so the MCP tools know the new preset.

The cart, checkout, shifts, reports and Kiro Chat need no changes.

---

## Judge Quick Demo Guide

Open the live demo, or run the app yourself (see [Run Locally](#run-locally), then use `http://localhost:3000` in place of the Vercel domain):

- **[KIRO Café](https://kiro-pos-6ezd.vercel.app/cafe)** (`/cafe`): add drinks and food, pick variants (Regular/Large), see the 5% service charge, and send a kitchen ticket.
- **[KIRO Retail](https://kiro-pos-6ezd.vercel.app/retail)** (`/retail`): fast checkout with no service charge and no kitchen ticket.
- **Kiroween Dark Mode in Kiro Chat:** switch to Dark and open Kiro Chat. Messages appear as parchment bubbles, the send button is a two-frame flying bat, and the clear button is a flaming pumpkin that burns the chat bubbles away.

### Kiro Chat commands

Direct actions run immediately and answer with a Result Card:

- Add or change items: `add 2 espresso`, `remove espresso`
- Hold a bill: `hold bill`
- Read actions: stock check, product search, cart contents, sales summary
- Switch preset or theme: `light mode`, `dark mode`, `kiroween mode`

Sensitive actions only create a **Proposal Card** with Approve and Reject buttons. Nothing changes until the cashier approves:

- Order discount: `discount 10%`
- Checkout: `checkout cash 50`
- Clear cart: `clear cart`
- Void the last transaction

Rejecting a card executes nothing. A card still pending after a reload is expired as rejected.

### Other things to try

- **Supervisor PIN:** voiding a transaction in Shift & Reports asks for the demo PIN `1234`.
- **Themes:** two modes, Light (clean minimalist) and Dark (Kiroween Midnight Glass, default), switchable from the sidebar or Settings. Older saved `kiroween` settings load as Dark.
- **Reset Demo Data:** Settings has a Reset Demo Data button that restores catalog, stock, shifts and transactions to the starting state.

---

## How We Built This with Kiro

Everything lives in [`.kiro/`](.kiro/).

**Steering docs (5)** in `.kiro/steering/`
- `product.md`: product vision and UX targets (always included)
- `tech.md`: tech stack and code standards (always included)
- `structure.md`: folder layout and naming conventions (always included)
- `pos-rules.md`: totals order, stock, payment and invoice rules (`fileMatch`: `src/components/pos/**`, `src/store/**`)
- `chat-safety.md`: approval rules for Kiro Chat (`fileMatch`: `src/components/chat/**`, `src/lib/chat/**`)

**Specs (4)** in `.kiro/specs/`, each with requirements, design and tasks
- `core-pos`: catalog, cart, discounts, stock, held bills
- `chat-copilot`: command engine, Result Cards, Proposal Cards
- `checkout-receipt`: split payment, receipts, kitchen tickets, invoice IDs
- `shift-reports-settings`: shifts, cash movements, reports, supervisor void, settings

**Agent Hooks (2)** in `.kiro/hooks/`
- `typecheck-on-save.json`: runs `npx tsc --noEmit` after saving any `.ts` or `.tsx` file.
- `pos-safety-audit.json`: after saving files in `src/store`, `src/components/pos` or `src/components/chat`, the agent checks for no `any`, `tabular-nums` on every price, and that sensitive chat actions still go through a Proposal Card.

**Custom MCP Server (1)**: `scripts/pos-mcp-server.mjs`, registered as `kiro-pos-tools` in `.kiro/settings/mcp.json`. It is plain Node.js ESM with zero dependencies and speaks JSON-RPC 2.0 over stdio. Tools:
- `list_skeleton_presets`: presets, routes, active modules, tax and service rules
- `search_seed_catalog`: search `apps/cafe-pos/catalog.ts` and `apps/retail-pos/catalog.ts` (24 products) by keyword, category or preset
- `simulate_pos_totals`: subtotal, discounts, service charge, tax and grand total using the official formula

`.kiro/settings/mcp.json` should contain:

```json
{
  "mcpServers": {
    "kiro-pos-tools": {
      "command": "node",
      "args": ["scripts/pos-mcp-server.mjs"],
      "disabled": false
    }
  }
}
```

---

## Environment Variables / AI Integration

Kiro Chat supports **Real AI** through Qwen 3.8 Flash, or any OpenAI-compatible API, using the `/api/chat` route handler. The AI is optional. With no API key the app works exactly as before: a built-in local command engine handles every message, so the demo needs no key.

Copy `.env.example` to `.env.local` and fill it in:

```bash
AI_API_KEY=                # leave empty to use the local engine
AI_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode/v1
AI_MODEL=qwen3.8-flash
```

How it behaves:

- Each chat message goes to `POST /api/chat` first. The key stays on the server and is never sent to the browser. `GET /api/chat` only reports `aiEnabled` and the model name.
- The AI can chat freely (menu ideas, pairings, today's sales) and run direct actions such as add, remove, hold, add product and restock. Product and variant IDs are checked against the live catalog.
- Sensitive actions (order discount, checkout, clear cart, void) always become a **Proposal Card** that waits for Approve or Reject, the same as typed commands.
- With no key, a network error, a 12 second timeout or an unreadable reply, the route returns `{ "fallback": true }` and the local engine answers instead.
- A small badge in the Ask Kiro drawer and in Settings shows whether the chat uses `Qwen 3.8 Flash` or `Local Engine`.

---

## Run Locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint     # ESLint
```

## License

Released under the [MIT License](LICENSE).
