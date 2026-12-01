import type { AppConfig } from "@/types/app-config.types"

/** App 2: KIRO Retail Store. `computeTotals` reads its rates from here. */
export const RETAIL_APP_CONFIG: AppConfig = {
  preset: "retail",
  storeName: "KIRO Retail Store",
  route: "/retail",
  serviceChargeRate: 0,
  taxRate: 0.1,
  features: { tables: false, kitchenTicket: false, barcodeScan: true },
  activeModules: ["Barcode", "SKU", "Fast Checkout"],
}
