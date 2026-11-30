import type { Metadata } from "next"

import { AppShell } from "@/components/layout/app-shell"

export const metadata: Metadata = {
  title: "KIRO Café App",
}

export default function CafePage() {
  return <AppShell initialPreset="fnb" />
}
