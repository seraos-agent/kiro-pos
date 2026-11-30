"use client"

import { cn } from "@/lib/utils"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import type { PresetFilter, StatusFilter } from "@/lib/report.utils"

interface ReportFiltersProps {
  presetFilter: PresetFilter
  statusFilter: StatusFilter
  onPresetChange: (value: PresetFilter) => void
  onStatusChange: (value: StatusFilter) => void
}

interface FilterOption<T extends string> {
  value: T
  label: string
}

const PRESET_OPTIONS: FilterOption<PresetFilter>[] = [
  { value: "all", label: SHIFT_LABELS.filterAll },
  { value: "fnb", label: SHIFT_LABELS.filterCafeFnb },
  { value: "retail", label: SHIFT_LABELS.filterRetail },
]

const STATUS_OPTIONS: FilterOption<StatusFilter>[] = [
  { value: "all", label: SHIFT_LABELS.filterAll },
  { value: "PAID", label: SHIFT_LABELS.filterPaid },
  { value: "VOIDED", label: SHIFT_LABELS.filterVoided },
]

interface FilterGroupProps<T extends string> {
  legend: string
  options: FilterOption<T>[]
  value: T
  onChange: (value: T) => void
}

function FilterGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
}: FilterGroupProps<T>) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{legend}</span>
      <div role="group" aria-label={legend} className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              value === option.value
                ? "border-accent bg-accent text-accent-fg"
                : "border-border bg-surface-alt text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ReportFilters({
  presetFilter,
  statusFilter,
  onPresetChange,
  onStatusChange,
}: ReportFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-6">
      <FilterGroup
        legend={SHIFT_LABELS.filterPresetGroup}
        options={PRESET_OPTIONS}
        value={presetFilter}
        onChange={onPresetChange}
      />
      <FilterGroup
        legend={SHIFT_LABELS.filterStatusGroup}
        options={STATUS_OPTIONS}
        value={statusFilter}
        onChange={onStatusChange}
      />
    </div>
  )
}
