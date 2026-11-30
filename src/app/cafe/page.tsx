import type { Metadata } from "next"
import { CafeApp } from "@apps/cafe-pos/cafe-app"

export const metadata: Metadata = {
  title: "KIRO Café App",
}

export default function CafePage() {
  return <CafeApp />
}
