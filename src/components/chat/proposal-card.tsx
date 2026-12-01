"use client"

import { Check, ShieldCheck, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PROPOSAL_LABELS } from "@/lib/chat/chat-labels.utils"
import { cn, formatPrice } from "@/lib/utils"
import { useChatStore } from "@/store/chat-store"
import type {
  ProposalCard as ProposalCardData,
  ProposalStatus,
} from "@/types/chat.types"

interface ProposalCardProps {
  proposal: ProposalCardData
}

interface DetailRow {
  label: string
  value: string
}

const STATUS_LABELS: Record<ProposalStatus, string> = {
  PENDING: PROPOSAL_LABELS.statusPending,
  APPROVED: PROPOSAL_LABELS.statusApproved,
  REJECTED: PROPOSAL_LABELS.statusRejected,
}

/** Dark-mode overrides use deeper inks so the badges stay readable on parchment. */
const STATUS_CLASSES: Record<ProposalStatus, string> = {
  PENDING:
    "border-primary/40 bg-primary/10 text-primary dark:border-[#4C2A85]/45 dark:bg-[#4C2A85]/10 dark:text-[#4C2A85]",
  APPROVED:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:border-emerald-700/45 dark:bg-emerald-700/10 dark:text-emerald-800",
  REJECTED:
    "border-destructive/40 bg-destructive/10 text-destructive dark:border-red-800/40 dark:bg-red-800/10 dark:text-red-800",
}

/** Section divider: plain line in Light mode, dashed sepia ink on parchment in Dark mode. */
const DIVIDER = "border-t border-border/60 dark:border-dashed dark:border-[#8B5E3C]/35"

function buildRows(proposal: ProposalCardData): DetailRow[] {
  const { params } = proposal
  const rows: DetailRow[] = []

  if (params.discount) {
    const { type, value } = params.discount
    rows.push({
      label: PROPOSAL_LABELS.discountValue,
      value: type === "percent" ? `${value}%` : formatPrice(value),
    })
  }
  if (params.method) {
    rows.push({ label: PROPOSAL_LABELS.paymentMethod, value: params.method })
  }
  if (params.grandTotal !== undefined) {
    rows.push({ label: PROPOSAL_LABELS.total, value: formatPrice(params.grandTotal) })
  }
  if (params.tendered !== undefined) {
    rows.push({ label: PROPOSAL_LABELS.tendered, value: formatPrice(params.tendered) })
  }
  if (params.changeDue !== undefined) {
    rows.push({ label: PROPOSAL_LABELS.changeDue, value: formatPrice(params.changeDue) })
  }
  return rows
}

function getDetailText(proposal: ProposalCardData): string | null {
  if (proposal.kind === "clear-cart") return PROPOSAL_LABELS.clearCartDetail
  if (proposal.kind === "void-transaction") return PROPOSAL_LABELS.voidDetail
  return null
}

/**
 * Approval card for sensitive actions. In Dark mode it is a parchment scroll like Kiro's
 * reply bubble (.parchment-bubble-kiro overrides background, border, radius, padding, shadow);
 * Approve stays a glowing purple button so the decision is unmistakable.
 */
export function ProposalCard({ proposal }: ProposalCardProps) {
  const approveProposal = useChatStore((s) => s.approveProposal)
  const rejectProposal = useChatStore((s) => s.rejectProposal)

  const rows = buildRows(proposal)
  const detailText = getDetailText(proposal)
  const isPending = proposal.status === "PENDING"
  const showFailure =
    proposal.status === "REJECTED" && !proposal.expired && Boolean(proposal.failureReason)

  return (
    <div
      className={cn(
        "parchment-bubble-kiro w-full max-w-sm overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm",
        isPending ? "border-primary/40" : "border-border"
      )}
    >
      <div className="flex items-start gap-3 p-4 dark:px-0 dark:pb-2 dark:pt-0">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-[#4C2A85]/12 dark:text-[#4C2A85]">
          <ShieldCheck className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold leading-tight dark:font-spooky dark:text-base dark:font-normal dark:tracking-wide dark:text-[#2A1810]">
              {proposal.title}
            </h3>
            <Badge variant="outline" className={cn(STATUS_CLASSES[proposal.status])}>
              {STATUS_LABELS[proposal.status]}
            </Badge>
          </div>
          {isPending && (
            <p className="mt-0.5 text-xs text-muted-foreground dark:text-[#6E4A32]">
              {PROPOSAL_LABELS.needsApproval}
            </p>
          )}
        </div>
      </div>

      {(rows.length > 0 || detailText) && (
        <div className={cn("space-y-1.5 px-4 py-3 text-sm dark:px-0 dark:py-2", DIVIDER)}>
          {detailText && (
            <p className="text-muted-foreground dark:font-spooky dark:text-base dark:tracking-wide dark:text-[#5C3B24]">
              {detailText}
            </p>
          )}
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground dark:font-spooky dark:text-base dark:tracking-wide dark:text-[#5C3B24]">
                {row.label}
              </span>
              <span className="font-medium tabular-nums dark:font-semibold dark:text-[#2A1810]">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {proposal.expired && (
        <p className={cn("px-4 py-3 text-xs text-muted-foreground dark:px-0 dark:py-2 dark:text-[#6E4A32]", DIVIDER)}>
          {PROPOSAL_LABELS.expiredNote}
        </p>
      )}

      {showFailure && (
        <p
          role="alert"
          className="border-t border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive dark:mt-1 dark:rounded-md dark:border-red-800/30 dark:bg-red-800/10 dark:px-2 dark:py-2 dark:text-red-800"
        >
          {proposal.failureReason}
        </p>
      )}

      {isPending && !proposal.expired && (
        <div className={cn("flex gap-2 p-3 dark:px-0 dark:pb-0 dark:pt-2.5", DIVIDER)}>
          <Button
            type="button"
            size="sm"
            className="flex-1 dark:shadow-[0_0_14px_rgba(124,92,255,0.55)]"
            aria-label={PROPOSAL_LABELS.approveAriaLabel}
            onClick={() => approveProposal(proposal.id)}
          >
            <Check aria-hidden="true" />
            {PROPOSAL_LABELS.approve}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="flex-1 dark:border-[#8B5E3C]/55 dark:bg-transparent dark:text-[#2A1810] dark:hover:bg-[#8B5E3C]/15 dark:hover:text-[#2A1810]"
            aria-label={PROPOSAL_LABELS.rejectAriaLabel}
            onClick={() => rejectProposal(proposal.id)}
          >
            <X aria-hidden="true" />
            {PROPOSAL_LABELS.reject}
          </Button>
        </div>
      )}
    </div>
  )
}
