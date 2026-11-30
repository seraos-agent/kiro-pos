import type { Metadata } from "next"

import { AppShell } from "@/components/layout/app-shell"

export const metadata: Metadata = {
  title: "KIRO Retail App",
}

export default function RetailPage() {
  return <AppShell initialPreset="retail" />
}
