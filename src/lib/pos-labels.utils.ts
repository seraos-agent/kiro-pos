export const BRAND_LABELS = {
  name: "Kiro",
  badge: "POS",
  logoAriaLabel: "Kiro POS",
} as const

export const NAV_LABELS = {
  posRegister: "POS Register",
  kiroChat: "Kiro Chat",
  shiftReports: "Shift & Reports",
  settings: "Settings",
  closeMenu: "Close menu",
  openMenu: "Open menu",
  collapseSidebar: "Collapse sidebar",
  expandSidebar: "Expand sidebar",
  presetPrefix: "Preset",
  themePrefix: "Theme",
  presetFnb: "Cafe & F&B",
  presetRetail: "Retail Store",
  themeLight: "Light",
  themeDark: "Dark Kiroween",
} as const

export const POS_TOOLBAR_LABELS = {
  gridView: "Grid view",
  listView: "List view",
  viewToggleAriaLabel: "Product view",
  itemCount: (n: number): string => `${n} ${n === 1 ? "item" : "items"}`,
} as const

export const PRODUCT_CARD_LABELS = {
  outOfStock: "Sold out",
  lowStock: (n: number): string => `${n} left`,
  discountPercent: (n: number): string => `-${n}%`,
  discountFixed: (amount: string): string => `-${amount}`,
  sizes: (n: number): string => `${n} sizes`,
} as const
