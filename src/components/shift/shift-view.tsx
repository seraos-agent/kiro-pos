"use client"

import { useMemo, useState, useSyncExternalStore } from "react"
import { Download } from "lucide-react"
import { ActiveShiftStatus } from "@/components/shift/active-shift-status"
import { CashMovementModal } from "@/components/shift/cash-movement-modal"
import { CloseShiftModal } from "@/components/shift/close-shift-modal"
import { OpenShiftCard } from "@/components/shift/open-shift-card"
import { ReportFilters } from "@/components/shift/report-filters"
import { ReportSummaryCards } from "@/components/shift/report-summary-cards"
import { SupervisorPinModal } from "@/components/shift/supervisor-pin-modal"
import { TransactionList } from "@/components/shift/transaction-list"
import { ReceiptModal } from "@/components/pos/receipt-modal"
import { Button } from "@/components/ui/button"
import {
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
  const transactions = useTransactionStore((s) => s.transactions)

  const [presetFilter, setPresetFilter] = useState<PresetFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [cashMovementOpen, setCashMovementOpen] = useState(false)
  const [closeShiftOpen, setCloseShiftOpen] = useState(false)
  const [voidTargetId, setVoidTargetId] = useState<string | null>(null)

  const summary = useMemo(() => computeReportSummary(transactions), [transactions])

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
      <div className="mx-auto w-full max-w-4xl p-4 md:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {SHIFT_LABELS.pageTitle}
        </h1>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-6 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        {SHIFT_LABELS.pageTitle}
      </h1>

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

      <ReportSummaryCards summary={summary} />

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <ReportFilters
            presetFilter={presetFilter}
            statusFilter={statusFilter}
            onPresetChange={setPresetFilter}
            onStatusChange={setStatusFilter}
          />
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
        <TransactionList
          transactions={visibleTransactions}
          onVoid={setVoidTargetId}
        />
      </div>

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
