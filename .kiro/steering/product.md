---
inclusion: always
---

# Product Vision: KIRO POS

## What is KIRO POS?
KIRO POS is a modern web point-of-sale that combines a conventional register with **Chat-to-POS**: the cashier types a free-text command in the chat, and the system runs it as a real register action.

Sensitive actions never run from a typed message alone. They wait for explicit approval on a **Proposal Card** in the UI. The four sensitive actions are the order discount, checkout, clear cart and void transaction (see `chat-safety.md`).

## Skeleton Crew: one core, two apps
KIRO POS is built for the Kiroween 2026 **Skeleton Crew** category. One lean core engine (the skeleton, in `src/`) powers two independent apps (in `apps/`). Each app is described by an `AppConfig` (store name, route, service charge, tax, feature switches, active modules) plus its own catalog. The skeleton reads the config and never forks per app.

| | `/cafe` KIRO Café & F&B (`fnb`) | `/retail` KIRO Retail Store (`retail`) |
|---|---|---|
| Folder | `apps/cafe-pos` | `apps/retail-pos` |
| Service charge | 5% | none |
| Tax | 10% | 10% |
| Features | tables, dine-in and takeaway, held bills, line notes, kitchen ticket | barcode scan field, fast checkout |
| Flow | pick a table, fill the order, send to the kitchen, pay | scan or pick products, cart, pay |

Both apps share the cart, stock, discounts, split payment, receipts, shifts, reports, Kiro Chat and themes. Adding a third vertical is described in `docs/ARCHITECTURE.md`.

## Chat-to-POS
- The cashier writes commands in the chat panel (for example "add 2 espresso", "discount 10%", "hold bill").
- Direct actions (add, remove, hold, read-only queries, theme and preset switch) run immediately and answer with a Result Card.
- Sensitive actions create a Proposal Card with Approve and Reject buttons. Nothing changes until the cashier approves.
- Real AI is optional. With an API key, `/api/chat` sends the message to an OpenAI-compatible model that also understands English and Indonesian. Without a key, or on any failure, a built-in local command engine (English) answers.
- Chat history is saved in the browser and can be cleared.

## Target UX
- **No login.** Open `/cafe` or `/retail` and start working.
- **Responsive.** Comfortable on a desktop register (1280px and up), a tablet (768px to 1024px) and a phone (below 768px).
- **Themes.** Two themes: **Light** and **Dark (Kiroween Midnight Glass)**. Dark is the default. A saved legacy `kiroween` setting loads as Dark.
- **Currency and language.** All amounts are USD. The UI language is English, with labels kept in constants so it can be translated later.
- **Performance.** First interaction in under 1 second, and no loading spinner on ordinary register actions.

## Main UI architecture
Routes are `/` (preset switcher), `/cafe` and `/retail`. Each one renders the same `AppShell` with its own preset. Inside the shell the sidebar switches between four views using `activeView` in `ui-store`.

```
AppShell
├── Sidebar (navigation, preset switcher, theme switcher)
└── MainContent
    ├── pos       → register (ProductGrid + CartPanel)
    ├── chat      → Kiro Chat
    ├── shift     → Shift & Reports
    └── settings  → Settings (themes, Skeleton Crew Blueprint, demo data reset)
```
