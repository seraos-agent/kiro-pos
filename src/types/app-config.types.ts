import type { BusinessPreset } from "@/store/ui-store"

/** Switches that let one core engine behave like different businesses. */
export interface AppFeatures {
  /** Dine-in or takeaway, table numbers and held (open) bills. */
  tables: boolean
  /** Per-line notes and a kitchen ticket on the receipt. */
  kitchenTicket: boolean
  /** Barcode scan field: Enter on an exact barcode adds the product. */
  barcodeScan: boolean
}

/**
 * The contract between the skeleton and one app. The skeleton reads these
 * values instead of checking which preset is active, so a new vertical is
 * mostly a new config object plus a catalog.
 */
export interface AppConfig {
  preset: BusinessPreset
  storeName: string
  route: string
  /** Fraction of the discounted net (0.05 = 5%, 0 = none). */
  serviceChargeRate: number
  /** Fraction applied after discounts (and service charge, if any). */
  taxRate: number
  features: AppFeatures
  activeModules: readonly string[]
}
