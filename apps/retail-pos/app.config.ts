import type { AppConfig } from "@/types/app-config.types"

/** App 2: KIRO Retail Store. Mirrors the rules in `computeTotals` (src/store/cart-store.ts). */
export const RETAIL_APP_CONFIG: AppConfig = {
  preset: "retail",
  storeName: "KIRO Retail Store",
  route: "/retail",
  serviceChargeRate: 0,
  taxRate: 0.1,
  activeModules: ["Barcode", "SKU", "Fast Checkout"],
}
