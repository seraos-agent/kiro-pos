import type { CartItem, CartTotals, OrderConfig } from "@/types/pos.types"

export type PaymentMethod = "Cash" | "Card" | "QR Pay"

export interface PaymentLine {
  method: PaymentMethod
  amount: number
  referenceCode?: string
}

export interface Transaction {
  id: string // INV-YYYYMMDD-NNN
  timestamp: string // ISO 8601
  preset: "fnb" | "retail"
  orderType: "dine-in" | "takeaway"
  tableNumber?: number
  items: CartItem[]
  totals: CartTotals
  paymentParts: PaymentLine[]
  cashTendered: number
  changeAmount: number
  status: "PAID" | "VOIDED"
}

export interface HeldBill {
  id: string
  items: CartItem[]
  orderConfig: OrderConfig
  preset: "fnb" | "retail"
  createdAt: string
}

export interface NewTransactionInput {
  preset: "fnb" | "retail"
  orderType: "dine-in" | "takeaway"
  tableNumber?: number
  items: CartItem[]
  totals: CartTotals
  paymentParts: PaymentLine[]
  changeAmount: number
}
