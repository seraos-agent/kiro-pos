export const BRAND_LABELS = {
  name: "Kiro",
  /** Wordmark pieces: the "i" is dotless (U+0131) so a sparkle can serve as its dot. */
  nameLead: "K",
  nameDotless: "ı",
  nameTail: "ro",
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

export const ADD_PRODUCT_LABELS = {
  button: "Add product",
  buttonAriaLabel: "Add a product",
  title: "Add product",
  description: (storeName: string): string => `New products are added to ${storeName}.`,
  name: "Name",
  namePlaceholder: "e.g. Brownie",
  category: "Category",
  categoryPlaceholder: "Pick or type a category",
  price: "Price",
  stock: "Starting stock",
  variants: "Sizes or variants (optional)",
  variantName: "Variant name",
  variantPrice: "Price",
  photo: "Photo (optional)",
  photoChoose: "Choose photo",
  photoChange: "Change photo",
  photoRemove: "Remove photo",
  photoHint: "JPG, PNG, WebP or GIF. It is resized to fit.",
  photoPreviewAlt: "Product photo preview",
  photoErrors: {
    type: "Choose a JPG, PNG, WebP or GIF image.",
    size: "That image is too large. Choose one under 8 MB.",
    read: "The image could not be read. Try another one.",
  },
  addVariant: "Add variant",
  removeVariant: "Remove variant",
  submit: "Add product",
  cancel: "Cancel",
  close: "Close",
  errors: {
    nameRequired: "Enter a product name.",
    nameTooLong: "The name is too long (60 characters max).",
    nameDuplicate: "A product with this name already exists.",
    categoryRequired: "Enter a category.",
    categoryTooLong: "The category is too long (60 characters max).",
    priceInvalid: "Enter a price above 0, with up to 2 decimals.",
    stockInvalid: "Enter a whole number of 0 or more.",
    variantInvalid: "Each variant needs a name and a price above 0 (6 variants max).",
    variantDuplicate: "Variant names must be different.",
  },
} as const

export const EDIT_PRODUCT_LABELS = {
  buttonAriaLabel: (name: string): string => `Edit ${name}`,
  title: "Edit product",
  description: (name: string, stock: number): string => `${name} · ${stock} in stock. Change stock with Restock.`,
  save: "Save changes",
  delete: "Delete",
  deleteTitle: (name: string): string => `Delete ${name}?`,
  deleteDescription: "This removes the product from the catalog. Past transactions keep their records.",
  deleteConfirm: "Yes, delete",
  deleteKeep: "Keep product",
  errors: {
    variantInUse: "A variant you removed is in the cart or on a held bill. Finish or discard that first.",
    notFound: "This product no longer exists.",
    deleteInCart: "This product is in the cart. Remove it from the cart first.",
    deleteOnHold: "This product is on a held bill. Resume or discard that bill first.",
  },
} as const

export const RESTOCK_LABELS = {
  buttonAriaLabel: (name: string): string => `Restock ${name}`,
  title: "Restock",
  description: (name: string, stock: number): string => `${name} · ${stock} in stock now`,
  quantity: "Quantity to add",
  submit: "Add stock",
  cancel: "Cancel",
  error: "Enter a whole number of 1 or more.",
} as const

export const SCAN_LABELS = {
  placeholderScan: "Scan barcode or search products…",
  placeholderSearch: "Search products…",
  added: (name: string): string => `Added ${name}`,
  notFound: (code: string): string => `No product with barcode ${code}`,
  soldOut: (name: string): string => `${name} is sold out`,
  pickVariant: (name: string): string => `${name} has options. Choose one below.`,
  barcodeLine: (code: string): string => `#${code}`,
} as const

export const PRODUCT_CARD_LABELS = {
  outOfStock: "Sold out",
  lowStock: (n: number): string => `${n} left`,
  discountPercent: (n: number): string => `-${n}%`,
  discountFixed: (amount: string): string => `-${amount}`,
  sizes: (n: number): string => `${n} sizes`,
} as const
