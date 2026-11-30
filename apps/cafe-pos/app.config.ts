import type { AppConfig } from "@/types/app-config.types"

/** App 1: KIRO Café & F&B. Mirrors the rules in `computeTotals` (src/store/cart-store.ts). */
export const CAFE_APP_CONFIG: AppConfig = {
  preset: "fnb",
  storeName: "KIRO Café & F&B",
  route: "/cafe",
  serviceChargeRate: 0.05,
  taxRate: 0.1,
  activeModules: ["Dine-In", "Table", "Kitchen Ticket"],
}
