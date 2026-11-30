import { AppShell } from "@/components/layout/app-shell"
import { CAFE_APP_CONFIG } from "@apps/cafe-pos/app.config"

export function CafeApp() {
  return <AppShell initialPreset={CAFE_APP_CONFIG.preset} />
}
