import { AppearanceSection } from "@/components/settings/appearance-section"
import { DemoDataSection } from "@/components/settings/demo-data-section"
import { SkeletonCrewBlueprintCard } from "@/components/settings/skeleton-crew-blueprint-card"

export function SettingsView() {
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-4 p-3 sm:gap-6 sm:p-6">
      <SkeletonCrewBlueprintCard />
      <AppearanceSection />
      <DemoDataSection />
    </div>
  )
}
