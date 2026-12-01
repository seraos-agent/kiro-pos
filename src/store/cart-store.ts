import { create } from "zustand"
import type {
  CartItem,
  CartTotals,
  DiscountSpec,
  OrderConfig,
  Product,
} from "@/types/pos.types"
import { getAppConfig } from "@/lib/app-registry"
import { roundHalfUp } from "@/lib/money.utils"
import { useCatalogStore } from "@/store/catalog-store"

export function computeTotals(
  items: CartItem[],
  preset: "fnb" | "retail",
  orderDiscount?: DiscountSpec
): CartTotals {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const itemDiscountTotal = items.reduce((sum, i) => {
    if (!i.manualDiscount) return sum
    const saving =
      i.manualDiscount.type === "percent"
        ? i.price * (i.manualDiscount.value / 100) * i.quantity
        : Math.min(i.manualDiscount.value, i.price) * i.quantity
    return sum + saving
  }, 0)
  const netSubtotal = Math.max(0, subtotal - itemDiscountTotal)
  const orderDiscountAmount = !orderDiscount
    ? 0
    : orderDiscount.type === "percent"
      ? (netSubtotal * orderDiscount.value) / 100
      : Math.min(orderDiscount.value, netSubtotal)
  const discountedNet = netSubtotal - orderDiscountAmount
  const { serviceChargeRate, taxRate } = getAppConfig(preset)
  const serviceCharge = discountedNet * serviceChargeRate
  const tax = (discountedNet + serviceCharge) * taxRate
  const grandTotal = discountedNet + serviceCharge + tax
  return {
    subtotal: roundHalfUp(subtotal),
    itemDiscountTotal: roundHalfUp(itemDiscountTotal),
    netSubtotal: roundHalfUp(netSubtotal),
    orderDiscount: roundHalfUp(orderDiscountAmount),
    discountedNet: roundHalfUp(discountedNet),
    serviceCharge: roundHalfUp(serviceCharge),
    tax: roundHalfUp(tax),
    grandTotal: roundHalfUp(grandTotal),
  }
}

/** Units of a product still free to add to the cart (0 when sold out or unknown). */
function availableStock(productId: string): number {
  const product = useCatalogStore.getState().allProducts.find((p) => p.id === productId)
  return product ? product.stock : 0
}

function itemKey(productId: string, variantId?: string): string {
  return `${productId}::${variantId ?? ""}`
}

function computeEffectivePrice(product: Product, variantId?: string): number {
  let base = product.basePrice
  if (variantId && product.variants) {
    const v = product.variants.find((v) => v.id === variantId)
    if (v) base = v.price
  }
  if (product.discount) {
    if (product.discount.type === "percent") {
      base = base * (1 - product.discount.value / 100)
    } else {
      base = Math.max(0, base - product.discount.value)
    }
  }
  return base
}

function computeItemName(product: Product, variantId?: string): string {
  if (variantId && product.variants) {
    const v = product.variants.find((v) => v.id === variantId)
    if (v) return `${product.name} (${v.name})`
  }
  return product.name
}

interface CartState {
  items: CartItem[]
  orderConfig: OrderConfig

  addItem: (product: Product, variantId?: string) => void
  removeItem: (productId: string, variantId?: string) => void
  incrementItem: (productId: string, variantId?: string) => void
  decrementItem: (productId: string, variantId?: string) => void
  setNote: (productId: string, variantId: string | undefined, note: string) => void
  setOrderType: (type: "dine-in" | "takeaway") => void
  setTableNumber: (n: number) => void
  setOrderDiscount: (spec: DiscountSpec) => boolean
  clearOrderDiscount: () => void
  clearAfterCheckout: () => void
  loadItemsFromBill: (items: CartItem[], orderConfig: OrderConfig) => void
  reset: () => void
  getTotals: (preset: "fnb" | "retail") => CartTotals
}

const DEFAULT_ORDER_CONFIG: OrderConfig = { type: "dine-in", tableNumber: 1 }

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  orderConfig: { ...DEFAULT_ORDER_CONFIG },

  addItem: (product, variantId) => {
    if (availableStock(product.id) <= 0) return
    const key = itemKey(product.id, variantId)
    const price = computeEffectivePrice(product, variantId)
    const name = computeItemName(product, variantId)
    const { items } = get()
    const existing = items.find(
      (i) => itemKey(i.productId, i.variantId) === key
    )
    if (existing) {
      set({
        items: items.map((i) =>
          itemKey(i.productId, i.variantId) === key
            ? { ...i, quantity: i.quantity + 1 }
            : i
        ),
      })
    } else {
      set({
        items: [
          ...items,
          { productId: product.id, variantId, name, price, quantity: 1 },
        ],
      })
    }
    useCatalogStore.getState().decrementStock(product.id, 1)
  },

  removeItem: (productId, variantId) => {
    const { items } = get()
    const key = itemKey(productId, variantId)
    const item = items.find((i) => itemKey(i.productId, i.variantId) === key)
    if (!item) return
    useCatalogStore.getState().restoreStock(productId, item.quantity)
    set({ items: items.filter((i) => itemKey(i.productId, i.variantId) !== key) })
  },

  incrementItem: (productId, variantId) => {
    const key = itemKey(productId, variantId)
    const inCart = get().items.some((i) => itemKey(i.productId, i.variantId) === key)
    if (!inCart || availableStock(productId) <= 0) return
    set((state) => ({
      items: state.items.map((i) =>
        itemKey(i.productId, i.variantId) === key
          ? { ...i, quantity: i.quantity + 1 }
          : i
      ),
    }))
    useCatalogStore.getState().decrementStock(productId, 1)
  },

  decrementItem: (productId, variantId) => {
    const key = itemKey(productId, variantId)
    const { items } = get()
    const item = items.find((i) => itemKey(i.productId, i.variantId) === key)
    if (!item) return
    useCatalogStore.getState().restoreStock(productId, 1)
    if (item.quantity <= 1) {
      set({ items: items.filter((i) => itemKey(i.productId, i.variantId) !== key) })
    } else {
      set({
        items: items.map((i) =>
          itemKey(i.productId, i.variantId) === key
            ? { ...i, quantity: i.quantity - 1 }
            : i
        ),
      })
    }
  },

  setNote: (productId, variantId, note) => {
    const key = itemKey(productId, variantId)
    set((state) => ({
      items: state.items.map((i) =>
        itemKey(i.productId, i.variantId) === key ? { ...i, note } : i
      ),
    }))
  },

  setOrderType: (type) => {
    set((state) => ({
      orderConfig: {
        ...state.orderConfig,
        type,
        tableNumber: type === "takeaway" ? undefined : (state.orderConfig.tableNumber ?? 1),
      },
    }))
  },

  setTableNumber: (n) => {
    if (n < 1 || n > 12) return
    set((state) => ({
      orderConfig: { ...state.orderConfig, tableNumber: n },
    }))
  },

  setOrderDiscount: (spec) => {
    const { type, value } = spec
    const valid =
      Number.isFinite(value) &&
      value >= 0 &&
      (type === "fixed" || value <= 100)
    if (!valid) return false
    set((state) => ({
      orderConfig: { ...state.orderConfig, orderDiscount: { type, value } },
    }))
    return true
  },

  clearOrderDiscount: () => {
    set((state) => ({
      orderConfig: { ...state.orderConfig, orderDiscount: undefined },
    }))
  },

  clearAfterCheckout: () => {
    set({ items: [], orderConfig: { ...DEFAULT_ORDER_CONFIG } })
  },

  loadItemsFromBill: (items, orderConfig) => {
    set({
      items: items.map((i) => ({ ...i })),
      orderConfig: { ...orderConfig },
    })
  },

  reset: () => {
    const { restoreStock } = useCatalogStore.getState()
    for (const item of get().items) {
      restoreStock(item.productId, item.quantity)
    }
    set({ items: [], orderConfig: { ...DEFAULT_ORDER_CONFIG } })
  },

  getTotals: (preset) => 
    computeTotals(get().items, preset, get().orderConfig.orderDiscount),
}))

// Refresh the persisted catalog snapshot whenever the cart changes (it adds cart-reserved stock).
useCartStore.subscribe(() => {
  useCatalogStore.setState({})
})
