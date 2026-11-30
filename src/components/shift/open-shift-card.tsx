"use client"

import { useState } from "react"
import type { FormEvent } from "react"
import { useShiftStore } from "@/store/shift-store"
import { validateOpeningFloat } from "@/lib/shift.utils"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import { Button } from "@/components/ui/button"

const INPUT_CLASS =
  "h-9 w-full rounded-lg border border-border bg-surface-alt px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

export function OpenShiftCard() {
  const openShift = useShiftStore((s) => s.openShift)
  const [name, setName] = useState<string>(SHIFT_LABELS.defaultCashierName)
  const [floatRaw, setFloatRaw] = useState<string>(
    SHIFT_LABELS.defaultOpeningFloat
  )
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (name.trim() === "") {
      setError(SHIFT_LABELS.errorCashierNameRequired)
      return
    }
    const openingFloat = validateOpeningFloat(floatRaw)
    if (openingFloat === null) {
      setError(SHIFT_LABELS.errorInvalidOpeningFloat)
      return
    }
    if (!openShift(name, openingFloat)) {
      setError(SHIFT_LABELS.errorInvalidOpeningFloat)
      return
    }
    setError(null)
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-surface p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-foreground">
          {SHIFT_LABELS.openShiftTitle}
        </h2>
        <p className="text-sm text-muted-foreground">
          {SHIFT_LABELS.openShiftDescription}
        </p>
      </div>

      <label className="flex flex-col gap-1.5 text-sm text-foreground">
        {SHIFT_LABELS.cashierName}
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          className={INPUT_CLASS}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm text-foreground">
        {SHIFT_LABELS.openingFloat}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">$</span>
          <input
            type="text"
            inputMode="decimal"
            value={floatRaw}
            onChange={(e) => {
              setFloatRaw(e.target.value)
              setError(null)
            }}
            aria-invalid={error !== null}
            className={`${INPUT_CLASS} tabular-nums`}
          />
        </div>
      </label>

      {error !== null && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" className="h-11 text-sm font-semibold">
        {SHIFT_LABELS.openShiftSubmit}
      </Button>
    </form>
  )
}
