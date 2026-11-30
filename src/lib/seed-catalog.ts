import type { Product } from "@/types/pos.types"
import { CAFE_CATALOG } from "@apps/cafe-pos/catalog"
import { RETAIL_CATALOG } from "@apps/retail-pos/catalog"
import {
  Coffee,
  Leaf,
  GlassWater,
  Sandwich,
  UtensilsCrossed,
  Apple,
  Star,
  Circle,
  Sun,
  Flame,
  Grape,
  Package,
  ShoppingBag,
  Zap,
  Heart,
  Sparkles,
  BookOpen,
  Square,
  ShoppingCart,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

export const ICON_MAP: Record<string, LucideIcon> = {
  Coffee,
  Leaf,
  GlassWater,
  Sandwich,
  UtensilsCrossed,
  Apple,
  Star,
  Circle,
  Sun,
  Flame,
  Grape,
  Package,
  ShoppingBag,
  Zap,
  Heart,
  Sparkles,
  BookOpen,
  Square,
}

export function getIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? ShoppingCart
}

export const SEED_CATALOG: Product[] = [...CAFE_CATALOG, ...RETAIL_CATALOG]
