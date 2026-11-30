# App 1: KIRO Café & F&B

Café app of the KIRO POS Skeleton Crew. It runs on the shared core engine with the `fnb` preset.

**Live:** [https://kiro-pos-6ezd.vercel.app/cafe](https://kiro-pos-6ezd.vercel.app/cafe)

| | |
|---|---|
| Route | `/cafe` (`src/app/cafe/page.tsx`) |
| Active modules | Dine-In, Table, Kitchen Ticket |
| Service charge | 5% of discounted net |
| Tax | 10% of (discounted net + service charge) |
| Catalog | 12 products: Coffee, Non-Coffee, Food, Pastry |

## Files

- `cafe-app.tsx`: `<CafeApp />`, renders `<AppShell initialPreset="fnb" />`.
- `app.config.ts`: store name, route, service charge, tax and active modules.
- `catalog.ts`: `CAFE_CATALOG`, the 12 café products.

The cart, checkout, shifts, reports and Kiro Chat live in `src/` and are shared with [`../retail-pos`](../retail-pos).
