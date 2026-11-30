import type { BusinessPreset } from "@/store/ui-store"

export interface AppConfig {
  preset: BusinessPreset
  storeName: string
  route: string
  /** Fraction of the discounted net (0.05 = 5%, 0 = none). */
  serviceChargeRate: number
  /** Fraction applied after discounts (and service charge, if any). */
  taxRate: number
  activeModules: readonly string[]
}
