# App 2: KIRO Retail Store

Retail app of the KIRO POS Skeleton Crew. It runs on the shared core engine with the `retail` preset.

**Live:** [https://kiro-pos-6ezd.vercel.app/retail](https://kiro-pos-6ezd.vercel.app/retail)

| | |
|---|---|
| Route | `/retail` (`src/app/retail/page.tsx`) |
| Active modules | Barcode, SKU, Fast Checkout |
| Service charge | None |
| Tax | 10% of discounted net |
| Catalog | 12 products: Beverages, Snacks, Accessories, Daily Needs |

## Files

- `retail-app.tsx`: `<RetailApp />`, renders `<AppShell initialPreset="retail" />`.
- `app.config.ts`: store name, route, service charge, tax and active modules.
- `catalog.ts`: `RETAIL_CATALOG`, the 12 retail products.

The cart, checkout, shifts, reports and Kiro Chat live in `src/` and are shared with [`../cafe-pos`](../cafe-pos).
