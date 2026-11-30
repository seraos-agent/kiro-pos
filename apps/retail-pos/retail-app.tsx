import { AppShell } from "@/components/layout/app-shell"
import { RETAIL_APP_CONFIG } from "@apps/retail-pos/app.config"

export function RetailApp() {
  return <AppShell initialPreset={RETAIL_APP_CONFIG.preset} />
}
