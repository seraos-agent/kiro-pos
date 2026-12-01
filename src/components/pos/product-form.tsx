"use client"

import { useId, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Plus, Trash2, X } from "lucide-react"
import { ProductImagePicker } from "@/components/pos/product-image-picker"
import { Button } from "@/components/ui/button"
import { nextVariantId } from "@/lib/catalog-edits.utils"
import { ADD_PRODUCT_LABELS, EDIT_PRODUCT_LABELS } from "@/lib/pos-labels.utils"
import {
  PRODUCT_LIMITS,
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from "@/lib/product-form.utils"
import { cn } from "@/lib/utils"
import { useCatalogStore } from "@/store/catalog-store"
import { useUiStore } from "@/store/ui-store"
import type { Product } from "@/types/pos.types"

const INPUT_CLASS =
  "h-10 w-full rounded-lg border border-border bg-surface-alt px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"

interface FieldProps {
  label: string
  error?: string
  children: ReactNode
}

function Field({ label, error, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5 text-sm text-foreground">
      {label}
      {children}
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </label>
  )
}

function initialValues(product: Product | undefined): ProductFormValues {
  if (!product) return { name: "", category: "", price: "", stock: "", variants: [] }
  return {
    name: product.name,
    category: product.category,
    price: product.basePrice.toFixed(2),
    stock: String(product.stock),
    variants: (product.variants ?? []).map((v) => ({
      id: v.id,
      name: v.name,
      price: v.price.toFixed(2),
    })),
  }
}

interface ProductFormProps {
  /** When set, the form edits this product. Otherwise it adds a new one. */
  product?: Product
  onDone: () => void
  /** Edit mode only: shows a Delete button that calls this. */
  onRequestDelete?: () => void
}

/** Shared by the Add and Edit dialogs. Mounted fresh on every open, so it starts from clean values. */
export function ProductForm({ product, onDone, onRequestDelete }: ProductFormProps) {
  const isEdit = product !== undefined
  const preset = useUiStore((s) => s.preset)
  const allProducts = useCatalogStore((s) => s.allProducts)
  const addProduct = useCatalogStore((s) => s.addProduct)
  const updateProduct = useCatalogStore((s) => s.updateProduct)
  const categoryListId = useId()

  const [values, setValues] = useState<ProductFormValues>(() => initialValues(product))
  const [errors, setErrors] = useState<ProductFormErrors>({})
  const [image, setImage] = useState(product?.imageUrl ?? "")
  const [submitError, setSubmitError] = useState<string | null>(null)

  const productPreset = product?.preset ?? preset
  const presetProducts = allProducts.filter((p) => p.preset === productPreset)
  const categories = Array.from(new Set(presetProducts.map((p) => p.category)))

  function update<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setSubmitError(null)
  }

  function updateVariant(index: number, key: "name" | "price", value: string) {
    update(
      "variants",
      values.variants.map((row, i) => (i === index ? { ...row, [key]: value } : row))
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = validateProductForm(values, presetProducts, product?.id)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }

    if (!product) {
      addProduct({
        name: result.value.name,
        category: result.value.category,
        preset,
        basePrice: result.value.basePrice,
        stock: result.value.stock,
        variants: result.value.variants,
        ...(image ? { imageUrl: image } : {}),
      })
      onDone()
      return
    }

    // Existing variants keep their ID so carts and held bills stay valid. New ones get a fresh ID.
    const taken = new Set(result.value.variants.flatMap((v) => (v.id ? [v.id] : [])))
    const variants = result.value.variants.map((v) => {
      const id = v.id ?? nextVariantId(product.id, taken)
      taken.add(id)
      return { id, name: v.name, price: v.price }
    })
    const outcome = updateProduct(product.id, {
      name: result.value.name,
      category: result.value.category,
      basePrice: result.value.basePrice,
      imageUrl: image,
      variants,
    })
    if (outcome === "ok") onDone()
    else if (outcome === "variant-in-use") setSubmitError(EDIT_PRODUCT_LABELS.errors.variantInUse)
    else setSubmitError(EDIT_PRODUCT_LABELS.errors.notFound)
  }

  const labels = ADD_PRODUCT_LABELS
  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-4">
        <Field label={labels.name} error={errors.name && labels.errors[errors.name]}>
          <input
            type="text"
            value={values.name}
            maxLength={PRODUCT_LIMITS.nameMax + 20}
            placeholder={labels.namePlaceholder}
            onChange={(e) => update("name", e.target.value)}
            aria-invalid={errors.name !== undefined}
            autoFocus
            className={INPUT_CLASS}
          />
        </Field>

        <Field label={labels.category} error={errors.category && labels.errors[errors.category]}>
          <input
            type="text"
            list={categoryListId}
            value={values.category}
            placeholder={labels.categoryPlaceholder}
            onChange={(e) => update("category", e.target.value)}
            aria-invalid={errors.category !== undefined}
            className={INPUT_CLASS}
          />
          <datalist id={categoryListId}>
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </Field>

        <div className={cn("grid gap-3", isEdit ? "grid-cols-1" : "grid-cols-2")}>
          <Field label={labels.price} error={errors.price && labels.errors[errors.price]}>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">$</span>
              <input
                type="text"
                inputMode="decimal"
                value={values.price}
                placeholder="0.00"
                onChange={(e) => update("price", e.target.value)}
                aria-invalid={errors.price !== undefined}
                className={cn(INPUT_CLASS, "tabular-nums")}
              />
            </div>
          </Field>
          {/* Stock is set here only for a new product. Existing stock changes through Restock. */}
          {!isEdit && (
            <Field label={labels.stock} error={errors.stock && labels.errors[errors.stock]}>
              <input
                type="text"
                inputMode="numeric"
                value={values.stock}
                placeholder="0"
                onChange={(e) => update("stock", e.target.value)}
                aria-invalid={errors.stock !== undefined}
                className={cn(INPUT_CLASS, "tabular-nums")}
              />
            </Field>
          )}
        </div>

        <ProductImagePicker
          value={image}
          onChange={(next) => {
            setImage(next)
            setSubmitError(null)
          }}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm text-foreground">{labels.variants}</legend>
          {values.variants.map((row, index) => (
            <div key={row.id ?? `new-${index}`} className="flex items-center gap-2">
              <input
                type="text"
                value={row.name}
                placeholder={labels.variantName}
                aria-label={labels.variantName}
                onChange={(e) => updateVariant(index, "name", e.target.value)}
                className={INPUT_CLASS}
              />
              <span className="text-sm text-muted-foreground">$</span>
              <input
                type="text"
                inputMode="decimal"
                value={row.price}
                placeholder="0.00"
                aria-label={labels.variantPrice}
                onChange={(e) => updateVariant(index, "price", e.target.value)}
                className={cn(INPUT_CLASS, "w-24 shrink-0 tabular-nums")}
              />
              <button
                type="button"
                aria-label={labels.removeVariant}
                onClick={() =>
                  update(
                    "variants",
                    values.variants.filter((_, i) => i !== index)
                  )
                }
                className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
              >
                <X size={16} />
              </button>
            </div>
          ))}
          {errors.variants && (
            <p role="alert" className="text-xs text-destructive">
              {labels.errors[errors.variants]}
            </p>
          )}
          {values.variants.length < PRODUCT_LIMITS.variantsMax && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => update("variants", [...values.variants, { name: "", price: "" }])}
            >
              <Plus size={14} aria-hidden="true" />
              {labels.addVariant}
            </Button>
          )}
        </fieldset>

        {submitError && (
          <p role="alert" className="text-sm text-destructive">
            {submitError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row-reverse">
        <Button type="submit" className="flex-1">
          {isEdit ? EDIT_PRODUCT_LABELS.save : labels.submit}
        </Button>
        <Button type="button" variant="outline" className="flex-1" onClick={onDone}>
          {labels.cancel}
        </Button>
        {isEdit && onRequestDelete && (
          <Button
            type="button"
            variant="outline"
            className="text-destructive sm:mr-auto"
            onClick={onRequestDelete}
          >
            <Trash2 size={14} aria-hidden="true" />
            {EDIT_PRODUCT_LABELS.delete}
          </Button>
        )}
      </div>
    </form>
  )
}
