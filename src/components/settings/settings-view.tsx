import { AiStatusSection } from "@/components/settings/ai-status-section"
import { AppearanceSection } from "@/components/settings/appearance-section"
import { DemoDataSection } from "@/components/settings/demo-data-section"
import { SkeletonCrewBlueprintCard } from "@/components/settings/skeleton-crew-blueprint-card"
import { SETTINGS_LABELS } from "@/lib/shift-labels.utils"

export function SettingsView() {
  return (
    // Same frame as the POS register and Shift pages: wallpaper, then frosted panels.
    <div className="ambient-bg pos-wallpaper h-full overflow-y-auto bg-background p-3">
      <div className="flex min-w-0 flex-col gap-3">
        <h1 className="px-1 text-2xl font-bold tracking-tight text-foreground">
          {SETTINGS_LABELS.pageTitle}
        </h1>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <AppearanceSection />
          <AiStatusSection />
        </div>
        <SkeletonCrewBlueprintCard />
        <DemoDataSection />
      </div>
    </div>
  )
}
