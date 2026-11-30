"use client"

import { useEffect } from "react"
import { useUiStore, type Theme } from "@/store/ui-store"

const THEME_CLASSES: Record<Theme, string> = {
  light: "theme-light",
  dark: "theme-dark",
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useUiStore((s) => s.theme)

  useEffect(() => {
    const root = document.documentElement
    // Hapus semua kelas tema sebelumnya
    Object.values(THEME_CLASSES).forEach((cls) => root.classList.remove(cls))
    // Pasang kelas tema aktif
    root.classList.add(THEME_CLASSES[theme])
  }, [theme])

  return <>{children}</>
}
