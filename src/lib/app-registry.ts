import type { BusinessPreset } from "@/store/ui-store"
import type { AppConfig } from "@/types/app-config.types"
import { CAFE_APP_CONFIG } from "@apps/cafe-pos/app.config"
import { RETAIL_APP_CONFIG } from "@apps/retail-pos/app.config"

/**
 * The one place the skeleton learns which apps exist. Adding a vertical means
 * adding its config here (the Record type fails to compile until you do).
 */
export const APP_CONFIGS: Record<BusinessPreset, AppConfig> = {
  fnb: CAFE_APP_CONFIG,
  retail: RETAIL_APP_CONFIG,
}

export function getAppConfig(preset: BusinessPreset): AppConfig {
  return APP_CONFIGS[preset]
}
