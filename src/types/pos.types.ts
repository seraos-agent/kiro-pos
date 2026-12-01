export interface Variant {
  id: string
  name: string
  price: number
}

export type DiscountSpec = {
  type: "percent" | "fixed"
  value: number
}

export interface Product {
  id: string
  name: string
  category: string
  preset: "fnb" | "retail"
  basePrice: number
  variants?: Variant[]
  discount?: DiscountSpec
  stock: number
  icon: string
  color: string
  imageUrl?: string
  /** EAN-13 code used by the retail scan field. */
  barcode?: string
}

export interface CartItem {
  productId: string
  variantId?: string
  name: string
  price: number
  quantity: number
  note?: string
  manualDiscount?: DiscountSpec
}

export interface OrderConfig {
  type: "dine-in" | "takeaway"
  tableNumber?: number
  orderDiscount?: DiscountSpec
}

export interface CartTotals {
  subtotal: number
  itemDiscountTotal: number
  netSubtotal: number
  orderDiscount: number
  discountedNet: number
  serviceCharge: number
  tax: number
  grandTotal: number
}
