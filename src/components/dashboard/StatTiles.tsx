import type { LucideIcon } from "lucide-react"
import { Warehouse, FlaskConical, PackageCheck, ClipboardList, AlertTriangle, TrendingUp } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { DashboardSnapshot } from "@/types/domain"
import { formatKgCompact, formatUsdCompact } from "@/lib/format"

function Tile({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
}: {
  icon: LucideIcon
  label: string
  value: string
  hint?: string
  tone?: "default" | "warning" | "destructive"
}) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 truncate text-xl font-semibold tracking-tight text-foreground">{value}</p>
          {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
        </div>
        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md",
            tone === "warning" && "bg-warning/20 text-warning-foreground",
            tone === "destructive" && "bg-destructive/15 text-destructive",
            tone === "default" && "bg-primary/10 text-primary",
          )}
        >
          <Icon className="size-4" />
        </div>
      </CardContent>
    </Card>
  )
}

export function StatTiles({ snapshot }: { snapshot: DashboardSnapshot }) {
  const availableBulkKg = snapshot.bulkInventory
    .filter((i) => i.status === "available")
    .reduce((s, i) => s + i.remainingKg, 0)

  const activeBatches = snapshot.batches.filter(
    (b) => b.status === "released" || b.status === "partially_returned",
  ).length

  const finishedKg = snapshot.finishedInventory
    .filter((i) => i.status !== "consumed")
    .reduce((s, i) => s + i.remainingKg, 0)

  const openOrders = snapshot.salesOrders.filter((o) => o.status !== "fulfilled").length
  const atRiskOrders = snapshot.salesOrders.filter((o) => o.status === "at_risk").length

  const flaggedBatches = snapshot.batches.filter((b) => b.varianceDisposition === "under_review").length

  const margin = snapshot.costRollups.reduce((s, r) => s + r.margin, 0)
  const revenue = snapshot.costRollups.reduce((s, r) => s + r.revenue, 0)
  const marginPct = revenue > 0 ? (margin / revenue) * 100 : 0

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      <Tile icon={Warehouse} label="Bulk stock available" value={formatKgCompact(availableBulkKg)} hint={`${snapshot.bulkInventory.length} lots on ledger`} />
      <Tile icon={FlaskConical} label="Batches in production" value={String(activeBatches)} hint="Released or partially returned" />
      <Tile icon={PackageCheck} label="Finished stock on hand" value={formatKgCompact(finishedKg)} hint="Available + reserved" />
      <Tile icon={ClipboardList} label="Open sales orders" value={String(openOrders)} hint={`${atRiskOrders} at risk of shortfall`} tone={atRiskOrders > 0 ? "warning" : "default"} />
      <Tile
        icon={AlertTriangle}
        label="Variance review queue"
        value={String(flaggedBatches)}
        hint="Outside contract tolerance"
        tone={flaggedBatches > 0 ? "destructive" : "default"}
      />
      <Tile icon={TrendingUp} label="Settled margin (6mo)" value={formatUsdCompact(margin)} hint={`${marginPct.toFixed(1)}% of revenue`} tone={margin < 0 ? "destructive" : "default"} />
    </div>
  )
}
