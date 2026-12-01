"use client"

import { useMemo, useState, useSyncExternalStore } from "react"
import { Download } from "lucide-react"
import { ActiveShiftStatus } from "@/components/shift/active-shift-status"
import { CashMovementModal } from "@/components/shift/cash-movement-modal"
import { CloseShiftModal } from "@/components/shift/close-shift-modal"
import { LastShiftCard } from "@/components/shift/last-shift-card"
import { OpenShiftCard } from "@/components/shift/open-shift-card"
import { PaymentBreakdownCard } from "@/components/shift/payment-breakdown-card"
import { ReportFilters } from "@/components/shift/report-filters"
import { ReportSummaryCards } from "@/components/shift/report-summary-cards"
import { SupervisorPinModal } from "@/components/shift/supervisor-pin-modal"
import { TransactionList } from "@/components/shift/transaction-list"
import { ReceiptModal } from "@/components/pos/receipt-modal"
import { Button } from "@/components/ui/button"
import {
  computePaymentBreakdown,
  computeReportSummary,
  downloadCsv,
  filterTransactions,
  sortByNewestFirst,
  transactionsToCsv,
  type PresetFilter,
  type StatusFilter,
} from "@/lib/report.utils"
import { SHIFT_LABELS } from "@/lib/shift-labels.utils"
import { computeCashSalesNet, computeExpectedCash } from "@/lib/shift.utils"
import { useShiftStore } from "@/store/shift-store"
import { useTransactionStore } from "@/store/transaction-store"

const CSV_FILENAME_PREFIX = "kiro-pos-transactions"

function subscribeNoop(): () => void {
  return () => {}
}

/** false during SSR and the first client render, true afterwards. */
function useIsMounted(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )
}

function buildCsvFilename(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${CSV_FILENAME_PREFIX}-${now.getFullYear()}-${month}-${day}.csv`
}

export function ShiftView() {
  const mounted = useIsMounted()
  const activeShift = useShiftStore((s) => s.activeShift)
  const closedShifts = useShiftStore((s) => s.closedShifts)
  const transactions = useTransactionStore((s) => s.transactions)

  const [presetFilter, setPresetFilter] = useState<PresetFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [cashMovementOpen, setCashMovementOpen] = useState(false)
  const [closeShiftOpen, setCloseShiftOpen] = useState(false)
  const [voidTargetId, setVoidTargetId] = useState<string | null>(null)

  const summary = useMemo(() => computeReportSummary(transactions), [transactions])
  const paymentBreakdown = useMemo(() => computePaymentBreakdown(transactions), [transactions])
  const lastClosedShift = closedShifts.length > 0 ? closedShifts[closedShifts.length - 1] : null

  const visibleTransactions = useMemo(
    () =>
      sortByNewestFirst(filterTransactions(transactions, presetFilter, statusFilter)),
    [transactions, presetFilter, statusFilter]
  )

  const expectedCash = activeShift
    ? computeExpectedCash(
        activeShift.openingFloat,
        activeShift.cashMovements,
        transactions,
        activeShift.openedAt
      )
    : 0
  const cashSalesNet = activeShift
    ? computeCashSalesNet(transactions, activeShift.openedAt)
    : 0

  function handleExportCsv() {
    if (visibleTransactions.length === 0) return
    downloadCsv(buildCsvFilename(new Date()), transactionsToCsv(visibleTransactions))
  }

  if (!mounted) {
    return (
      <div className="ambient-bg pos-wallpaper h-full p-3">
        <h1 className="px-1 text-2xl font-bold tracking-tight text-foreground">
          {SHIFT_LABELS.pageTitle}
        </h1>
      </div>
    )
  }

  return (
    // Same frame as the POS register: wallpaper, a main column and a right-hand panel.
    // Below md the page scrolls as one column with the shift panel on top.
    <div className="ambient-bg pos-wallpaper flex h-full flex-col gap-3 overflow-y-auto bg-background p-3 md:flex-row md:overflow-hidden">
      <section className="flex min-w-0 flex-col gap-3 md:min-h-0 md:flex-1">
        <h1 className="shrink-0 px-1 text-2xl font-bold tracking-tight text-foreground">
          {SHIFT_LABELS.pageTitle}
        </h1>

        <ReportSummaryCards summary={summary} />

        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface/90 shadow-sm backdrop-blur-md md:min-h-0 md:flex-1">
          <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-b border-border p-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-semibold text-foreground">
                  {SHIFT_LABELS.transactionsPanelTitle}
                </h2>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {SHIFT_LABELS.transactionCount(visibleTransactions.length)}
                </span>
              </div>
              <ReportFilters
                presetFilter={presetFilter}
                statusFilter={statusFilter}
                onPresetChange={setPresetFilter}
                onStatusChange={setStatusFilter}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={visibleTransactions.length === 0}
              onClick={handleExportCsv}
            >
              <Download size={14} aria-hidden="true" />
              {SHIFT_LABELS.exportCsv}
            </Button>
          </div>
          <div className="md:min-h-0 md:flex-1 md:overflow-y-auto">
            <TransactionList transactions={visibleTransactions} onVoid={setVoidTargetId} />
          </div>
        </div>
      </section>

      <aside className="order-first w-full shrink-0 self-start overflow-y-auto md:self-stretch rounded-2xl border border-border bg-surface/90 shadow-sm backdrop-blur-md md:order-last md:max-h-full md:w-80 lg:w-96">
        {activeShift ? (
          <ActiveShiftStatus
            shift={activeShift}
            expectedCash={expectedCash}
            onCashInOut={() => setCashMovementOpen(true)}
            onCloseShift={() => setCloseShiftOpen(true)}
          />
        ) : (
          <OpenShiftCard />
        )}
        <div className="border-t border-border">
          <PaymentBreakdownCard rows={paymentBreakdown} />
        </div>
        <div className="border-t border-border">
          <LastShiftCard shift={lastClosedShift} />
        </div>
      </aside>

      {activeShift && (
        <>
          <CashMovementModal
            open={cashMovementOpen}
            expectedCash={expectedCash}
            onClose={() => setCashMovementOpen(false)}
          />
          <CloseShiftModal
            open={closeShiftOpen}
            onOpenChange={setCloseShiftOpen}
            expectedCash={expectedCash}
            cashSalesNet={cashSalesNet}
          />
        </>
      )}

      <SupervisorPinModal
        open={voidTargetId !== null}
        transactionId={voidTargetId}
        onClose={() => setVoidTargetId(null)}
      />
      {/* ReceiptModal is otherwise only mounted inside PosLayout. */}
      <ReceiptModal />
    </div>
  )
}
