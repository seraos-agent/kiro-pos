/** Browser-only helpers that turn a picked photo into a small JPEG data URL for localStorage. */

export const IMAGE_LIMITS = {
  /** Largest file the cashier may pick. */
  maxFileBytes: 8 * 1024 * 1024,
  /** Longest side after resizing, in pixels. */
  maxSide: 640,
  /** The stored data URL stays under this size so localStorage is not filled by one photo. */
  maxDataUrlChars: 200_000,
} as const

const ACCEPTED_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp", "image/gif"]
const QUALITY_STEPS: readonly number[] = [0.82, 0.7, 0.55, 0.4]

export const IMAGE_ACCEPT = ACCEPTED_TYPES.join(",")

export type ImageErrorCode = "type" | "size" | "read"

export type ImageResult =
  | { ok: true; dataUrl: string }
  | { ok: false; error: ImageErrorCode }

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Image could not be decoded"))
    }
    image.src = url
  })
}

/** Resizes to at most `maxSide` px and re-encodes as JPEG. Never throws. */
export async function fileToProductImage(file: File): Promise<ImageResult> {
  if (!ACCEPTED_TYPES.includes(file.type)) return { ok: false, error: "type" }
  if (file.size > IMAGE_LIMITS.maxFileBytes) return { ok: false, error: "size" }

  try {
    const image = await loadImage(file)
    const scale = Math.min(1, IMAGE_LIMITS.maxSide / Math.max(image.width, image.height))
    const width = Math.max(1, Math.round(image.width * scale))
    const height = Math.max(1, Math.round(image.height * scale))

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d")
    if (!context) return { ok: false, error: "read" }
    // JPEG has no transparency, so paint white first for PNG and WebP photos.
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)

    for (const quality of QUALITY_STEPS) {
      const dataUrl = canvas.toDataURL("image/jpeg", quality)
      if (dataUrl.length <= IMAGE_LIMITS.maxDataUrlChars) return { ok: true, dataUrl }
    }
    return { ok: false, error: "size" }
  } catch {
    return { ok: false, error: "read" }
  }
}
