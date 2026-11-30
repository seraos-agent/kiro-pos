import type { Metadata } from "next"
import { RetailApp } from "@apps/retail-pos/retail-app"

export const metadata: Metadata = {
  title: "KIRO Retail App",
}

export default function RetailPage() {
  return <RetailApp />
}
