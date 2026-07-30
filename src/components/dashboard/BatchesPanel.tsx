import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable } from "@/components/dashboard/DataTable"
import { StatusBadge } from "@/components/dashboard/StatusBadge"
import { formatDate, formatKg, formatPct } from "@/lib/format"
import type { BlendBatch } from "@/types/domain"

interface Row {
  batchId: string
  skuCode: string
  centreName: string
  status: BlendBatch["status"]
  releasedKg: number
  releasedOn: string
  progress: number
  variancePct: number | null
}

const columns: ColumnDef<Row, any>[] = [
  { accessorKey: "batchId", header: "Batch" },
  { accessorKey: "skuCode", header: "SKU" },
  { accessorKey: "centreName", header: "Mixing centre" },
  {
    accessorKey: "releasedOn",
    header: "Released",
    cell: ({ row }) => formatDate(row.original.releasedOn),
  },
  {
    accessorKey: "releasedKg",
    header: "Released qty",
    cell: ({ row }) => formatKg(row.original.releasedKg),
  },
  {
    accessorKey: "progress",
    header: "Returned",
    cell: ({ row }) => {
      const pct = Math.min(100, Math.round(row.original.progress * 100))
      return (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-muted-foreground">{pct}%</span>
        </div>
      )
    },
  },
  {
    accessorKey: "variancePct",
    header: "Variance",
    cell: ({ row }) =>
      row.original.variancePct === null ? (
        <span className="text-xs text-muted-foreground">—</span>
      ) : (
        <span className="text-xs tabular-nums">{formatPct(row.original.variancePct)}</span>
      ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} kind="batch" />,
  },
]

export function BatchesPanel({ batches }: { batches: BlendBatch[] }) {
  const rows: Row[] = useMemo(
    () =>
      batches
        .filter((b) => b.status !== "draft")
        .map((b) => ({
          batchId: b.batchId,
          skuCode: b.skuCode,
          centreName: b.centreName,
          status: b.status,
          releasedKg: b.releasedKg,
          releasedOn: b.releasedOn,
          progress: b.releasedKg > 0 ? (b.totalFinishedKg + b.totalExcessBulkKg + b.totalDeclaredLossKg) / b.releasedKg : 0,
          variancePct: b.unexplainedVariancePct,
        }))
        .sort((a, b) => (a.releasedOn < b.releasedOn ? 1 : -1))
        .slice(0, 8),
    [batches],
  )

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Blend batches — release &amp; return</CardTitle>
        <p className="text-xs text-muted-foreground">
          Production and selling run in parallel — this tracks the release/return round-trip per batch.
        </p>
      </CardHeader>
      <CardContent>
        <DataTable columns={columns} data={rows} />
      </CardContent>
    </Card>
  )
}
