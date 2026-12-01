import type { AppConfig } from "@/types/app-config.types"

/** App 1: KIRO Café & F&B. `computeTotals` reads its rates from here. */
export const CAFE_APP_CONFIG: AppConfig = {
  preset: "fnb",
  storeName: "KIRO Café & F&B",
  route: "/cafe",
  serviceChargeRate: 0.05,
  taxRate: 0.1,
  features: { tables: true, kitchenTicket: true, barcodeScan: false },
  activeModules: ["Dine-In", "Table", "Kitchen Ticket"],
}
