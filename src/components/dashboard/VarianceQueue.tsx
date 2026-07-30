import { AlertTriangle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/dashboard/StatusBadge"
import { formatKg, formatPct } from "@/lib/format"
import type { BlendBatch } from "@/types/domain"

export function VarianceQueue({ batches }: { batches: BlendBatch[] }) {
  const flagged = batches.filter((b) => b.varianceDisposition === "under_review")

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <AlertTriangle className="size-4 text-destructive" />
          Variance review queue
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Outside contract tolerance at closure. Governs payment only — stock already entered inventory.
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {flagged.length === 0 && (
          <p className="rounded-md border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
            Nothing flagged — every closed batch settled within tolerance.
          </p>
        )}
        {flagged.map((b) => (
          <div key={b.batchId} className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-foreground">{b.batchId}</p>
                <StatusBadge status={b.varianceDisposition} kind="variance" />
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {b.skuCode} · {b.centreName} · released {formatKg(b.releasedKg)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums text-destructive">
                  {b.unexplainedVariancePct !== null ? formatPct(b.unexplainedVariancePct) : "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">unexplained</p>
              </div>
              <Button size="sm" variant="outline" className="h-7 text-xs">
                Review
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
