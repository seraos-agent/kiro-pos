"use client"

import { useCartStore } from "@/store/cart-store"
import { useHeldBillsStore } from "@/store/held-bills-store"
import { useUiStore } from "@/store/ui-store"
import { getAppConfig } from "@/lib/app-registry"
import { CART_LABELS } from "@/lib/checkout-labels.utils"
import { formatPrice } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { OrderDiscountControl } from "@/components/pos/order-discount-control"

export function CartSummary() {
  const preset = useUiStore((s) => s.preset)
  const openPayment = useUiStore((s) => s.openPayment)
  const addHeldBill = useHeldBillsStore((s) => s.addHeldBill)
  const {
    items,
    orderConfig,
    getTotals,
    clearAfterCheckout,
  } = useCartStore()
  const totals = getTotals(preset)
  const isEmpty = items.length === 0
  const discountKey = orderConfig.orderDiscount
    ? `${orderConfig.orderDiscount.type}-${orderConfig.orderDiscount.value}`
    : "none"

  function handleCharge() {
    if (isEmpty) return
    openPayment()
  }

  function handleHold() {
    if (isEmpty) return
    addHeldBill(items, orderConfig, preset)
    clearAfterCheckout()
  }

  return (
    <div className="flex flex-col gap-3 p-4 border-t border-border bg-surface">
      {/* Order discount */}
      <OrderDiscountControl key={discountKey} />

      {/* Fee rows */}
      <div className="flex flex-col gap-1.5 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>{CART_LABELS.subtotal}</span>
          <span className="tabular-nums">{formatPrice(totals.subtotal)}</span>
        </div>
        {totals.itemDiscountTotal > 0 && (
          <div className="flex justify-between text-success">
            <span>{CART_LABELS.itemDiscount}</span>
            <span className="tabular-nums">
              −{formatPrice(totals.itemDiscountTotal)}
            </span>
          </div>
        )}
        {totals.orderDiscount > 0 && (
          <div className="flex justify-between text-success">
            <span>{CART_LABELS.orderDiscount}</span>
            <span className="tabular-nums">
              −{formatPrice(totals.orderDiscount)}
            </span>
          </div>
        )}
        {getAppConfig(preset).serviceChargeRate > 0 && (
          <div className="flex justify-between text-muted-foreground">
            <span>{CART_LABELS.service}</span>
            <span className="tabular-nums">{formatPrice(totals.serviceCharge)}</span>
          </div>
        )}
        <div className="flex justify-between text-muted-foreground">
          <span>{CART_LABELS.tax}</span>
          <span className="tabular-nums">{formatPrice(totals.tax)}</span>
        </div>
        <div className="flex justify-between font-bold text-foreground text-base pt-1 border-t border-border">
          <span>{CART_LABELS.grandTotal}</span>
          <span className="tabular-nums">{formatPrice(totals.grandTotal)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleHold}
          disabled={isEmpty}
          className="h-11 px-4 text-sm font-semibold"
        >
          {CART_LABELS.hold}
        </Button>
        <Button
          type="button"
          onClick={handleCharge}
          disabled={isEmpty}
          className="flex-1 h-11 text-sm font-semibold tabular-nums"
        >
          {isEmpty
            ? CART_LABELS.addItemsToCharge
            : `${CART_LABELS.charge} ${formatPrice(totals.grandTotal)}`}
        </Button>
      </div>
    </div>
  )
}
