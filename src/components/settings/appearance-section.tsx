"use client"

import { Coffee, Moon, Palette, ShoppingBag, Sun } from "lucide-react"
import { SettingsPanel } from "@/components/settings/settings-panel"
import { useUiStore, type BusinessPreset, type Theme } from "@/store/ui-store"
import { SETTINGS_LABELS } from "@/lib/shift-labels.utils"
import { cn } from "@/lib/utils"

interface OptionMeta<T extends string> {
  value: T
  label: string
  icon: React.ReactNode
}

const THEME_OPTIONS: ReadonlyArray<OptionMeta<Theme>> = [
  { value: "light", label: SETTINGS_LABELS.themeLight, icon: <Sun size={16} /> },
  { value: "dark", label: SETTINGS_LABELS.themeDark, icon: <Moon size={16} /> },
]

const PRESET_OPTIONS: ReadonlyArray<OptionMeta<BusinessPreset>> = [
  { value: "fnb", label: SETTINGS_LABELS.presetCafe, icon: <Coffee size={16} /> },
  { value: "retail", label: SETTINGS_LABELS.presetRetail, icon: <ShoppingBag size={16} /> },
]

interface OptionGroupProps<T extends string> {
  title: string
  options: ReadonlyArray<OptionMeta<T>>
  selected: T
  onSelect: (value: T) => void
}

function OptionGroup<T extends string>({
  title,
  options,
  selected,
  onSelect,
}: OptionGroupProps<T>) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <div role="group" aria-label={title} className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const isSelected = option.value === selected
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(option.value)}
              className={cn(
                "flex min-w-0 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                isSelected
                  ? "border-accent bg-accent text-accent-fg"
                  : "border-border bg-surface-alt text-foreground hover:bg-border"
              )}
            >
              <span className="shrink-0">{option.icon}</span>
              <span className="truncate">{option.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function AppearanceSection() {
  const theme = useUiStore((s) => s.theme)
  const preset = useUiStore((s) => s.preset)
  const setTheme = useUiStore((s) => s.setTheme)
  const setPreset = useUiStore((s) => s.setPreset)

  return (
    <SettingsPanel
      title={SETTINGS_LABELS.appearanceTitle}
      description={SETTINGS_LABELS.appearanceDescription}
      icon={Palette}
    >
      <OptionGroup
        title={SETTINGS_LABELS.themeGroup}
        options={THEME_OPTIONS}
        selected={theme}
        onSelect={setTheme}
      />
      <OptionGroup
        title={SETTINGS_LABELS.presetGroup}
        options={PRESET_OPTIONS}
        selected={preset}
        onSelect={setPreset}
      />
    </SettingsPanel>
  )
}
