export const DEMO_SUPERVISOR_PIN = "1234"

export const SHIFT_LABELS = {
  pageTitle: "Shift & Reports",

  openShiftTitle: "Open Shift",
  openShiftDescription: "Start a shift with an opening float.",
  cashierName: "Cashier name",
  openingFloat: "Opening float",
  openShiftSubmit: "Open Shift",
  defaultCashierName: "Alex",
  defaultOpeningFloat: "100.00",

  shiftOpenBadge: "Shift Open",
  startedAt: "Started",
  cashier: "Cashier",
  cashIn: "Cash In",
  cashOut: "Cash Out",
  expectedCash: "Expected Cash",
  cashInOut: "Cash In / Out",
  closeShift: "Close Shift",

  cashMovementTitle: "Cash In / Out",
  cashMovementType: "Type",
  cashMovementAmount: "Amount",
  cashMovementReason: "Reason",
  cashMovementSubmit: "Save",
  cancel: "Cancel",

  closeShiftTitle: "Close Shift",
  countedCash: "Counted cash",
  variance: "Variance",
  closeShiftConfirm: "Confirm Close",

  reportToday: "Today's Revenue",
  reportTransactions: "Transactions",
  reportAverageOrder: "Average Order",
  reportVoided: "Voided",

  filterPresetGroup: "Preset",
  filterStatusGroup: "Status",
  filterAll: "All",
  filterCafeFnb: "Café & F&B",
  filterRetail: "Retail",
  filterPaid: "PAID",
  filterVoided: "VOIDED",

  paymentBreakdownTitle: "Payments today",
  paymentBreakdownEmpty: "No paid sales yet today.",
  paymentCount: (count: number): string => (count === 1 ? "1 sale" : `${count} sales`),
  lastShiftTitle: "Last shift",
  lastShiftEmpty: "No closed shifts yet.",
  lastShiftClosed: "Closed",
  varianceBalanced: "Balanced",
  transactionsPanelTitle: "Transactions",
  transactionCount: (count: number): string => (count === 1 ? "1 transaction" : `${count} transactions`),
  emptyState: "No transactions match the selected filters.",
  exportCsv: "Export CSV",
  receipt: "Receipt",
  void: "Void",
  statusPaid: "PAID",
  statusVoided: "VOIDED",

  errorCashierNameRequired: "Enter a cashier name.",
  errorInvalidOpeningFloat: "Enter an opening float of 0 or more.",
  errorInvalidCashAmount: "Enter an amount greater than 0.",
  errorReasonRequired: "Enter a reason.",
  errorCashOutExceedsExpected: "Cash out cannot exceed the expected cash.",
  errorMovementRejected: "The cash movement could not be saved.",
  errorInvalidCountedCash: "Enter counted cash of 0 or more.",
  errorCloseRejected: "The shift could not be closed.",
} as const

export const CASH_MOVEMENT_TYPE_LABELS = {
  in: "Cash In",
  out: "Cash Out",
} as const

export const SUPERVISOR_PIN_LABELS = {
  title: "Supervisor Approval",
  description: "Enter the supervisor PIN to void this transaction.",
  pinLabel: "Supervisor PIN",
  hint: "Demo PIN: 1234",
  confirm: "Void Transaction",
  cancel: "Cancel",
  errorWrongPin: "Incorrect PIN. The transaction was not voided.",
  errorVoidFailed: "This transaction can no longer be voided.",
} as const

export const SETTINGS_LABELS = {
  pageTitle: "Settings",

  blueprintTitle: "Skeleton Crew Blueprint",
  blueprintDescription:
    "One core engine powers two presets. Each preset app turns on a different set of modules.",
  cafeAppLink: "KIRO Café App",
  retailAppLink: "KIRO Retail App",
  cafeModulesTitle: "Café modules",
  retailModulesTitle: "Retail modules",

  appearanceTitle: "Appearance & Preferences",
  appearanceDescription: "Pick the theme and the business preset used by the register.",
  themeGroup: "Theme",
  presetGroup: "Preset",
  themeLight: "Light",
  themeDark: "Dark Kiroween",
  presetCafe: "KIRO Café",
  presetRetail: "KIRO Retail",

  demoDataTitle: "Demo Data Control",
  demoDataDescription:
    "Start over with the original catalog, stock and an empty history. Theme and preset stay as they are.",
  resetDemoData: "Reset All Demo Data",
  resetConfirmTitle: "Reset all demo data?",
  resetConfirmDescription:
    "This restores stock to the seed catalog and clears transactions, held bills, the cart, chat history, and shifts. Your theme and preset stay the same.",
  resetConfirm: "Yes, reset",
  resetCancel: "Cancel",
  resetSuccess: "Demo data has been reset.",
} as const

export const CAFE_MODULES = ["Dine-In", "Table", "Kitchen Ticket"] as const

export const RETAIL_MODULES = ["Barcode", "SKU", "Fast Checkout"] as const
