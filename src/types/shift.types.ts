export interface CashMovement {
  id: string
  type: "in" | "out"
  amount: number
  reason: string
  timestamp: string // ISO 8601
}

export interface ActiveShift {
  id: string
  cashierName: string
  openedAt: string // ISO 8601
  openingFloat: number
  cashMovements: CashMovement[]
}

export interface ClosedShift {
  id: string
  cashierName: string
  openedAt: string // ISO 8601
  closedAt: string // ISO 8601
  openingFloat: number
  cashMovements: CashMovement[]
  expectedCash: number
  countedCash: number
  variance: number
}
