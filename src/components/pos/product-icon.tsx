import { ShoppingCart } from "lucide-react"
import { ICON_MAP } from "@/lib/seed-catalog"

interface ProductIconProps {
  name: string
  size: number
  className?: string
}

export function ProductIcon({ name, size, className }: ProductIconProps) {
  const Icon = Object.hasOwn(ICON_MAP, name) ? ICON_MAP[name] : ShoppingCart
  return <Icon size={size} className={className} />
}
