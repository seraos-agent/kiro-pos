import type { BusinessPreset } from "@/store/ui-store"

export const STORE_NAMES: Record<BusinessPreset, string> = {
  fnb: "KIRO Café",
  retail: "KIRO Retail",
}

export const PRESET_LABELS: Record<BusinessPreset, string> = {
  fnb: "F&B",
  retail: "Retail",
}

export const CART_LABELS = {
  charge: "Charge",
  hold: "Hold",
  subtotal: "Subtotal",
  itemDiscount: "Item discount",
  orderDiscount: "Order discount",
  service: "Service (5%)",
  tax: "Tax (10%)",
  grandTotal: "Grand Total",
  addItemsToCharge: "Add items to charge",
  dineIn: "Dine-In",
  takeaway: "Takeaway",
  table: "Table",
} as const

export const ORDER_DISCOUNT_LABELS = {
  title: "Order discount",
  percent: "Percent",
  fixed: "Fixed",
  valuePlaceholder: "Value",
  apply: "Apply",
  clear: "Clear",
  errorInvalid: "Enter a percent from 0 to 100, or a fixed amount of 0 or more.",
} as const

export const PAYMENT_LABELS = {
  title: "Payment",
  grandTotal: "Grand Total",
  methodCash: "Cash",
  methodCard: "Card",
  methodQrPay: "QR Pay",
  method: "Payment method",
  amount: "Amount",
  fillRemaining: "Fill remaining",
  referenceCode: "Reference code (optional)",
  add: "Add",
  remove: "Remove",
  paymentLines: "Payments",
  noPayments: "No payments added yet",
  totalPaid: "Total paid",
  remaining: "Remaining",
  changeDue: "Change due",
  confirm: "Confirm Payment",
  completePayment: "Complete Payment",
  cancel: "Cancel",
  close: "Close",
  description: "Choose how the customer pays.",
  exact: "Exact",
  cashReceived: "Cash received",
  change: "Change",
  splitPayment: "Split payment",
  splitHint: "Add payments until the remaining balance is $0.00.",
  cardQrFullHint: "The full Grand Total is charged to this method.",
  errorInvalidAmount: "Enter an amount greater than 0.",
  errorNonCashExceeds: "Card and QR Pay total cannot exceed the Grand Total.",
  errorReferenceTooLong: "Reference code can be at most 32 characters.",
} as const

export const RECEIPT_LABELS = {
  title: "Receipt",
  invoice: "Invoice",
  date: "Date",
  time: "Time",
  preset: "Preset",
  orderType: "Order type",
  table: "Table",
  dineIn: "Dine-in",
  takeaway: "Takeaway",
  items: "Items",
  itemDiscount: "Item discount",
  note: "Note",
  subtotal: "Subtotal",
  itemDiscountTotal: "Item discount total",
  orderDiscount: "Order discount",
  service: "Service (5%)",
  tax: "Tax (10%)",
  grandTotal: "Grand Total",
  payments: "Payments",
  reference: "Ref",
  totalPaid: "Total paid",
  changeDue: "Change due",
  quantitySeparator: "x",
  thankYou: "Thank you!",
  print: "Print",
  printReceipt: "Print Receipt",
  close: "Close",
  receiptTab: "Receipt",
  kitchenTicketTab: "Kitchen Ticket",
} as const

export const KITCHEN_TICKET_LABELS = {
  title: "Kitchen Ticket",
  invoice: "Invoice",
  time: "Time",
  orderType: "Order type",
  table: "Table",
  dineIn: "Dine-in",
  takeaway: "Takeaway",
  note: "Note",
  quantitySeparator: "x",
  print: "Print Kitchen Ticket",
} as const

export const HELD_BILLS_LABELS = {
  title: "Held bills",
  items: "items",
  table: "Table",
  heldAt: "Held at",
  resume: "Resume",
  delete: "Delete",
  confirmDelete: "Delete this held bill? Reserved stock will be released.",
  confirmDeleteYes: "Yes, delete",
  confirmDeleteNo: "Keep",
  errorCartNotEmpty: "Hold or complete the current bill before resuming a held bill.",
} as const
