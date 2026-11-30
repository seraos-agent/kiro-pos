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

const STATUS_CLASSES: Record<ProposalStatus, string> = {
  PENDING: "border-primary/40 bg-primary/10 text-primary",
  APPROVED: "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  REJECTED: "border-destructive/40 bg-destructive/10 text-destructive",
}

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
        "w-full max-w-sm overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm",
        isPending ? "border-primary/40" : "border-border"
      )}
    >
      <div className="flex items-start gap-3 p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ShieldCheck className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold leading-tight">{proposal.title}</h3>
            <Badge variant="outline" className={cn(STATUS_CLASSES[proposal.status])}>
              {STATUS_LABELS[proposal.status]}
            </Badge>
          </div>
          {isPending && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {PROPOSAL_LABELS.needsApproval}
            </p>
          )}
        </div>
      </div>

      {(rows.length > 0 || detailText) && (
        <div className="space-y-1.5 border-t border-border/60 px-4 py-3 text-sm">
          {detailText && <p className="text-muted-foreground">{detailText}</p>}
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{row.label}</span>
              <span className="font-medium tabular-nums">{row.value}</span>
            </div>
          ))}
        </div>
      )}

      {proposal.expired && (
        <p className="border-t border-border/60 px-4 py-3 text-xs text-muted-foreground">
          {PROPOSAL_LABELS.expiredNote}
        </p>
      )}

      {showFailure && (
        <p
          role="alert"
          className="border-t border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          {proposal.failureReason}
        </p>
      )}

      {isPending && !proposal.expired && (
        <div className="flex gap-2 border-t border-border/60 p-3">
          <Button
            type="button"
            size="sm"
            className="flex-1"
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
            className="flex-1"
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
