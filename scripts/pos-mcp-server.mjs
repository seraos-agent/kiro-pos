#!/usr/bin/env node
// KIRO POS local MCP server. Zero dependencies, JSON-RPC 2.0 over stdio.
// Messages are newline-delimited JSON (MCP stdio transport).

import { readFileSync } from "node:fs"
import { createInterface } from "node:readline"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const CATALOG_SOURCES = [
  { path: resolve(ROOT, "apps/cafe-pos/catalog.ts"), exportName: "CAFE_CATALOG" },
  { path: resolve(ROOT, "apps/retail-pos/catalog.ts"), exportName: "RETAIL_CATALOG" },
]
const PROTOCOL_VERSION = "2024-11-05"
const SERVER_INFO = { name: "kiro-pos-tools", version: "1.0.0" }

// ── Presets (mirror of steering pos-rules.md and shift-labels.utils.ts) ─────
const PRESETS = [
  {
    preset: "fnb",
    app: "KIRO Café & F&B",
    route: "/cafe",
    activeModules: ["Dine-In", "Table", "Kitchen Ticket"],
    serviceChargeRate: 0.05,
    taxRate: 0.1,
    rules: "Service charge 5% of discounted net; tax 10% of (discounted net + service charge).",
  },
  {
    preset: "retail",
    app: "KIRO Retail Store",
    route: "/retail",
    activeModules: ["Barcode", "SKU", "Fast Checkout"],
    serviceChargeRate: 0,
    taxRate: 0.1,
    rules: "No service charge; tax 10% of discounted net.",
  },
]

// ── Money (same as src/lib/money.utils.ts) ───────────────────────────────────
function roundHalfUp(value) {
  if (!Number.isFinite(value)) return value
  const sign = value < 0 ? -1 : 1
  const cents = Number((Math.abs(value) * 100).toPrecision(15))
  const rounded = Math.round(cents) / 100
  return rounded === 0 ? 0 : sign * rounded
}

// ── Catalog parsing (read from apps/*/catalog.ts) ───────────────────
function parseCatalogFile({ path, exportName }) {
  const src = readFileSync(path, "utf8")
  const start = src.indexOf(`export const ${exportName}`)
  if (start === -1) throw new Error(`${exportName} not found in ${path}`)
  const body = src.slice(src.indexOf("[", src.indexOf("=", start)))
  const products = []
  const blockRe = /^ {2}\{\r?\n([\s\S]*?)^ {2}\},/gm
  let m
  while ((m = blockRe.exec(body)) !== null) {
    const block = m[1]
    const str = (key) => block.match(new RegExp(`^\\s{4}${key}:\\s*"([^"]*)"`, "m"))?.[1]
    const num = (key) => {
      const v = block.match(new RegExp(`^\\s{4}${key}:\\s*([\\d.]+)`, "m"))?.[1]
      return v === undefined ? undefined : Number(v)
    }
    const product = {
      id: str("id"),
      name: str("name"),
      category: str("category"),
      preset: str("preset"),
      basePrice: num("basePrice"),
      stock: num("stock"),
    }
    const disc = block.match(/discount:\s*\{\s*type:\s*"(percent|fixed)",\s*value:\s*([\d.]+)\s*\}/)
    if (disc) product.discount = { type: disc[1], value: Number(disc[2]) }
    const variants = [...block.matchAll(/\{\s*id:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*price:\s*([\d.]+)\s*\}/g)]
    if (variants.length) {
      product.variants = variants.map((v) => ({ id: v[1], name: v[2], price: Number(v[3]) }))
    }
    if (product.id) products.push(product)
  }
  return products
}

function loadCatalog() {
  return CATALOG_SOURCES.flatMap(parseCatalogFile)
}

function effectivePrice(product, variantId) {
  let base = product.basePrice
  if (variantId && product.variants) {
    const v = product.variants.find((x) => x.id === variantId)
    if (v) base = v.price
  }
  if (product.discount) {
    base =
      product.discount.type === "percent"
        ? base * (1 - product.discount.value / 100)
        : Math.max(0, base - product.discount.value)
  }
  return base
}

// ── Tools ────────────────────────────────────────────────────────────────────
const discountSchema = {
  type: "object",
  properties: {
    type: { type: "string", enum: ["percent", "fixed"] },
    value: { type: "number", minimum: 0 },
  },
  required: ["type", "value"],
}

const TOOLS = [
  {
    name: "list_skeleton_presets",
    description:
      "List the Skeleton Crew presets (fnb at /cafe, retail at /retail) with active modules and tax/service rules.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "search_seed_catalog",
    description:
      "Search products in apps/cafe-pos/catalog.ts and apps/retail-pos/catalog.ts by keyword, category, or preset. All filters are optional.",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "Case-insensitive match on product name or id." },
        category: { type: "string", description: "Case-insensitive exact category, e.g. Coffee." },
        preset: { type: "string", enum: ["fnb", "retail"] },
      },
    },
  },
  {
    name: "simulate_pos_totals",
    description:
      "Simulate KIRO POS totals: item discounts, order discount, service charge (fnb only 5%), tax 10%, grand total. Items use productId from the seed catalog or an explicit unitPrice.",
    inputSchema: {
      type: "object",
      properties: {
        preset: { type: "string", enum: ["fnb", "retail"] },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              productId: { type: "string" },
              variantId: { type: "string" },
              unitPrice: { type: "number", minimum: 0 },
              quantity: { type: "integer", minimum: 1 },
              manualDiscount: discountSchema,
            },
            required: ["quantity"],
          },
        },
        orderDiscount: discountSchema,
      },
      required: ["preset", "items"],
    },
  },
]

function simulateTotals(args) {
  const { preset, items, orderDiscount } = args ?? {}
  if (preset !== "fnb" && preset !== "retail") throw new Error('preset must be "fnb" or "retail"')
  if (!Array.isArray(items)) throw new Error("items must be an array")
  const catalog = items.some((i) => i && i.productId) ? loadCatalog() : []

  const lines = items.map((item, idx) => {
    if (!item || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error(`items[${idx}].quantity must be a positive integer`)
    }
    let price = item.unitPrice
    if (item.productId) {
      const product = catalog.find((p) => p.id === item.productId)
      if (!product) throw new Error(`items[${idx}]: unknown productId "${item.productId}"`)
      price = effectivePrice(product, item.variantId)
    }
    if (typeof price !== "number" || !(price >= 0)) {
      throw new Error(`items[${idx}] needs a productId or a non-negative unitPrice`)
    }
    return { price, quantity: item.quantity, manualDiscount: item.manualDiscount }
  })

  const subtotal = lines.reduce((s, i) => s + i.price * i.quantity, 0)
  const discountTotal = lines.reduce((s, i) => {
    const d = i.manualDiscount
    if (!d) return s
    const saving =
      d.type === "percent"
        ? i.price * (d.value / 100) * i.quantity
        : Math.min(d.value, i.price) * i.quantity
    return s + saving
  }, 0)
  const netSubtotal = Math.max(0, subtotal - discountTotal)
  const orderDiscountAmount = !orderDiscount
    ? 0
    : orderDiscount.type === "percent"
      ? (netSubtotal * orderDiscount.value) / 100
      : Math.min(orderDiscount.value, netSubtotal)
  const discountedNet = netSubtotal - orderDiscountAmount
  const serviceCharge = preset === "fnb" ? discountedNet * 0.05 : 0
  const tax = (discountedNet + serviceCharge) * 0.1
  const grandTotal = discountedNet + serviceCharge + tax

  return {
    preset,
    currency: "USD",
    subtotal: roundHalfUp(subtotal),
    discountTotal: roundHalfUp(discountTotal + orderDiscountAmount),
    itemDiscountTotal: roundHalfUp(discountTotal),
    orderDiscount: roundHalfUp(orderDiscountAmount),
    netSubtotal: roundHalfUp(netSubtotal),
    discountedNet: roundHalfUp(discountedNet),
    serviceCharge: roundHalfUp(serviceCharge),
    tax: roundHalfUp(tax),
    grandTotal: roundHalfUp(grandTotal),
  }
}

function callTool(name, args) {
  switch (name) {
    case "list_skeleton_presets":
      return PRESETS
    case "search_seed_catalog": {
      const { keyword, category, preset } = args ?? {}
      const kw = typeof keyword === "string" ? keyword.trim().toLowerCase() : ""
      const cat = typeof category === "string" ? category.trim().toLowerCase() : ""
      const results = loadCatalog().filter(
        (p) =>
          (!preset || p.preset === preset) &&
          (!cat || p.category.toLowerCase() === cat) &&
          (!kw || p.name.toLowerCase().includes(kw) || p.id.toLowerCase().includes(kw))
      )
      return { count: results.length, products: results }
    }
    case "simulate_pos_totals":
      return simulateTotals(args)
    default:
      return undefined
  }
}

// ── JSON-RPC over stdio ──────────────────────────────────────────────────────
function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n")
}

function handle(msg) {
  const { id, method, params } = msg
  const isRequest = id !== undefined && id !== null

  switch (method) {
    case "initialize":
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      })
    case "notifications/initialized":
      return
    case "ping":
      return isRequest && send({ jsonrpc: "2.0", id, result: {} })
    case "tools/list":
      return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } })
    case "tools/call": {
      const name = params?.name
      if (!TOOLS.some((t) => t.name === name)) {
        return send({ jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool: ${name}` } })
      }
      try {
        const data = callTool(name, params?.arguments)
        return send({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] },
        })
      } catch (err) {
        return send({
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
          },
        })
      }
    }
    default:
      if (isRequest) {
        send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } })
      }
  }
}

const rl = createInterface({ input: process.stdin, terminal: false })
rl.on("line", (line) => {
  const text = line.trim()
  if (!text) return
  let msg
  try {
    msg = JSON.parse(text)
  } catch {
    return send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })
  }
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return send({ jsonrpc: "2.0", id: msg?.id ?? null, error: { code: -32600, message: "Invalid Request" } })
  }
  try {
    handle(msg)
  } catch (err) {
    if (msg.id !== undefined && msg.id !== null) {
      send({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: String(err) } })
    }
  }
})
