"use client"

import { useRef, useState } from "react"
import type { ChangeEvent } from "react"
import { ImagePlus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fileToProductImage, IMAGE_ACCEPT, type ImageErrorCode } from "@/lib/image.utils"
import { ADD_PRODUCT_LABELS } from "@/lib/pos-labels.utils"

interface ProductImagePickerProps {
  /** Resized JPEG data URL, or "" when no photo is chosen. */
  value: string
  onChange: (dataUrl: string) => void
}

/** Lets the cashier pick a photo from the device (or camera on phones). Preview and remove included. */
export function ProductImagePicker({ value, onChange }: ProductImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ImageErrorCode | null>(null)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Reset so picking the same file again still fires a change event.
    event.target.value = ""
    if (!file) return
    setBusy(true)
    setError(null)
    const result = await fileToProductImage(file)
    setBusy(false)
    if (result.ok) onChange(result.dataUrl)
    else setError(result.error)
  }

  const labels = ADD_PRODUCT_LABELS
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm text-foreground">{labels.photo}</span>
      <div className="flex items-center gap-3">
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-surface-alt text-muted-foreground">
          {value ? (
            // Plain <img>: the source is a local data URL, so next/image has nothing to optimize.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={labels.photoPreviewAlt}
              draggable={false}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <ImagePlus size={24} aria-hidden="true" />
          )}
        </div>
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              {value ? labels.photoChange : labels.photoChoose}
            </Button>
            {value && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                onClick={() => {
                  onChange("")
                  setError(null)
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
                {labels.photoRemove}
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{labels.photoHint}</p>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {labels.photoErrors[error]}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        onChange={handleFile}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  )
}
