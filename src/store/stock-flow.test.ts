import fc from "fast-check"
import { beforeEach, describe, expect, it } from "vitest"
import { SEED_CATALOG } from "@/lib/seed-catalog"
import { useCartStore } from "@/store/cart-store"
import { useCatalogStore } from "@/store/catalog-store"
import { useHeldBillsStore } from "@/store/held-bills-store"
import type { Product } from "@/types/pos.types"

const PRODUCT_COUNT = 3
const BASE_PRODUCTS: Product[] = SEED_CATALOG.filter((p) => p.preset === "fnb").slice(0, PRODUCT_COUNT)

type Operation =
  | { kind: "add"; product: number }
  | { kind: "increment"; product: number }
  | { kind: "decrement"; product: number }
  | { kind: "remove"; product: number }
  | { kind: "clear" }
  | { kind: "hold" }
  | { kind: "discardHeld" }
  | { kind: "resumeHeld" }
  | { kind: "checkout" }

const productIndex = fc.integer({ min: 0, max: PRODUCT_COUNT - 1 })

const operationArb: fc.Arbitrary<Operation> = fc.oneof(
  { weight: 4, arbitrary: productIndex.map((product): Operation => ({ kind: "add", product })) },
  { weight: 3, arbitrary: productIndex.map((product): Operation => ({ kind: "increment", product })) },
  { weight: 2, arbitrary: productIndex.map((product): Operation => ({ kind: "decrement", product })) },
  { weight: 1, arbitrary: productIndex.map((product): Operation => ({ kind: "remove", product })) },
  { weight: 1, arbitrary: fc.constant<Operation>({ kind: "clear" }) },
  { weight: 1, arbitrary: fc.constant<Operation>({ kind: "hold" }) },
  { weight: 1, arbitrary: fc.constant<Operation>({ kind: "discardHeld" }) },
  { weight: 1, arbitrary: fc.constant<Operation>({ kind: "resumeHeld" }) },
  { weight: 1, arbitrary: fc.constant<Operation>({ kind: "checkout" }) }
)

function resetStores(initialStock: number[]): void {
  const products = BASE_PRODUCTS.map((p, i) => ({ ...p, variants: undefined, stock: initialStock[i] }))
  useCatalogStore.setState({ allProducts: products, products, activePreset: "fnb" })
  useCartStore.setState({ items: [], orderConfig: { type: "dine-in", tableNumber: 1 } })
  useHeldBillsStore.setState({ heldBills: [] })
}

function stockOf(productId: string): number {
  return useCatalogStore.getState().allProducts.find((p) => p.id === productId)?.stock ?? NaN
}

function quantityIn(items: { productId: string; quantity: number }[], productId: string): number {
  return items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0)
}

/** Units that left the shop through completed checkouts, per product id. */
function applyOperation(op: Operation, sold: Map<string, number>): void {
  const cart = useCartStore.getState()
  const target = "product" in op ? BASE_PRODUCTS[op.product] : undefined
  switch (op.kind) {
    case "add":
      if (target) cart.addItem(target)
      break
    case "increment":
      if (target) cart.incrementItem(target.id)
      break
    case "decrement":
      if (target) cart.decrementItem(target.id)
      break
    case "remove":
      if (target) cart.removeItem(target.id)
      break
    case "clear":
      cart.reset()
      break
    case "hold": {
      if (cart.items.length === 0) break
      useHeldBillsStore.getState().addHeldBill(cart.items, cart.orderConfig, "fnb")
      cart.clearAfterCheckout()
      break
    }
    case "discardHeld": {
      const bill = useHeldBillsStore.getState().heldBills[0]
      if (bill) useHeldBillsStore.getState().discardHeldBill(bill.id)
      break
    }
    case "resumeHeld": {
      const bill = useHeldBillsStore.getState().heldBills[0]
      if (!bill || cart.items.length > 0) break
      useHeldBillsStore.getState().removeHeldBill(bill.id)
      cart.loadItemsFromBill(bill.items, bill.orderConfig)
      break
    }
    case "checkout": {
      for (const item of cart.items) {
        sold.set(item.productId, (sold.get(item.productId) ?? 0) + item.quantity)
      }
      cart.clearAfterCheckout()
      break
    }
  }
}

describe("stock flow", () => {
  beforeEach(() => resetStores([5, 5, 5]))

  it("never lets the cart exceed the available stock", () => {
    const [product] = BASE_PRODUCTS
    resetStores([2, 5, 5])
    const cart = useCartStore.getState()
    cart.addItem(product)
    cart.incrementItem(product.id)
    cart.incrementItem(product.id)
    cart.addItem(product)
    expect(quantityIn(useCartStore.getState().items, product.id)).toBe(2)
    expect(stockOf(product.id)).toBe(0)
  })

  it("conserves stock across any sequence of cart, hold, discard and checkout actions", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 4 }), { minLength: PRODUCT_COUNT, maxLength: PRODUCT_COUNT }),
        fc.array(operationArb, { maxLength: 40 }),
        (initialStock, operations) => {
          resetStores(initialStock)
          const sold = new Map<string, number>()
          for (const op of operations) {
            applyOperation(op, sold)
            BASE_PRODUCTS.forEach((product, i) => {
              const inCart = quantityIn(useCartStore.getState().items, product.id)
              const onHold = useHeldBillsStore
                .getState()
                .heldBills.reduce((sum, bill) => sum + quantityIn(bill.items, product.id), 0)
              const stock = stockOf(product.id)
              expect(stock).toBeGreaterThanOrEqual(0)
              expect(stock + inCart + onHold + (sold.get(product.id) ?? 0)).toBe(initialStock[i])
            })
          }
        }
      ),
      { numRuns: 200 }
    )
  })

  it("restores all stock when the cart is cleared", () => {
    fc.assert(
      fc.property(fc.array(productIndex, { maxLength: 20 }), (picks) => {
        resetStores([3, 3, 3])
        for (const pick of picks) useCartStore.getState().addItem(BASE_PRODUCTS[pick])
        useCartStore.getState().reset()
        BASE_PRODUCTS.forEach((product) => expect(stockOf(product.id)).toBe(3))
      })
    )
  })
})
