import { cn } from "@/lib/utils"

type Tone = "neutral" | "info" | "success" | "warning" | "destructive"

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-secondary text-secondary-foreground",
  success: "bg-success/15 text-success",
  warning: "bg-warning/20 text-warning-foreground",
  destructive: "bg-destructive/15 text-destructive",
}

const BATCH_STATUS_TONE: Record<string, Tone> = {
  draft: "neutral",
  released: "info",
  partially_returned: "warning",
  closed: "success",
  cancelled: "destructive",
}

const VARIANCE_TONE: Record<string, Tone> = {
  not_applicable: "neutral",
  within_tolerance: "success",
  under_review: "warning",
  accepted_full: "info",
  settled_partial: "destructive",
}

const ORDER_TONE: Record<string, Tone> = {
  reserved: "info",
  partially_fulfilled: "warning",
  fulfilled: "success",
  at_risk: "destructive",
}

const BULK_TONE: Record<string, Tone> = {
  available: "success",
  reserved: "warning",
  consumed: "neutral",
}

const DOC_TONE: Record<string, Tone> = {
  active: "success",
  void: "destructive",
}

const SOURCE_TONE: Record<string, Tone> = {
  seeded: "info",
  manual: "neutral",
}

const CERTIFICATION_TONE: Record<string, Tone> = {
  certified: "success",
  pending: "warning",
  none: "neutral",
}

const LABELS: Record<string, string> = {
  draft: "Draft",
  released: "Released",
  partially_returned: "Partially returned",
  closed: "Closed",
  cancelled: "Cancelled",
  not_applicable: "N/A",
  within_tolerance: "Within tolerance",
  under_review: "Under review",
  accepted_full: "Accepted in full",
  settled_partial: "Partial settlement",
  reserved: "Reserved",
  partially_fulfilled: "Partially fulfilled",
  fulfilled: "Fulfilled",
  at_risk: "At risk",
  available: "Available",
  consumed: "Consumed",
  active: "Active",
  void: "Void",
  seeded: "Seeded",
  manual: "Manual",
  certified: "Certified",
  pending: "Pending",
  none: "None",
}

const TONE_MAPS = {
  batch: BATCH_STATUS_TONE,
  variance: VARIANCE_TONE,
  order: ORDER_TONE,
  bulk: BULK_TONE,
  document: DOC_TONE,
  source: SOURCE_TONE,
  certification: CERTIFICATION_TONE,
} as const

export function StatusBadge({
  status,
  kind,
}: {
  status: string
  kind: keyof typeof TONE_MAPS
}) {
  const tone = TONE_MAPS[kind][status] ?? "neutral"
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium",
        TONE_CLASSES[tone],
      )}
    >
      {LABELS[status] ?? status}
    </span>
  )
}
