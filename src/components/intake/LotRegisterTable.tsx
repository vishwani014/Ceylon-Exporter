import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DataTable } from "@/components/dashboard/DataTable"
import { StatusBadge } from "@/components/dashboard/StatusBadge"
import { AddManualLotDialog } from "@/components/intake/AddManualLotDialog"
import { formatDate, formatKg, formatUsd } from "@/lib/format"
import type { AuctionLot } from "@/types/domain"

const columns: ColumnDef<AuctionLot, any>[] = [
  { accessorKey: "lotRef", header: "Lot ref" },
  {
    accessorKey: "source",
    header: "Source",
    cell: ({ row }) => <StatusBadge status={row.original.source} kind="source" />,
  },
  { accessorKey: "purchasedOn", header: "Purchased", cell: ({ row }) => formatDate(row.original.purchasedOn) },
  { accessorKey: "seller", header: "Seller" },
  { accessorKey: "grade", header: "Grade" },
  { accessorKey: "district", header: "District" },
  {
    accessorKey: "quantityKg",
    header: "Quantity",
    cell: ({ row }) => formatKg(row.original.quantityKg),
  },
  {
    accessorKey: "price",
    header: "Price / kg",
    cell: ({ row }) => formatUsd(row.original.price),
  },
  {
    id: "cupCharacteristics",
    header: "Cup characteristics",
    cell: ({ row }) => row.original.qualityAttributes.cupCharacteristics,
  },
  {
    id: "liquorColor",
    header: "Liquor color",
    cell: ({ row }) => row.original.qualityAttributes.liquorColor,
  },
  {
    accessorKey: "certificationStatus",
    header: "Certification",
    cell: ({ row }) => <StatusBadge status={row.original.certificationStatus} kind="certification" />,
  },
]

export function LotRegisterTable({ lots }: { lots: AuctionLot[] }) {
  const [filter, setFilter] = useState<"all" | AuctionLot["source"]>("all")

  const rows = useMemo(() => {
    const sorted = [...lots].sort((a, b) => (a.purchasedOn < b.purchasedOn ? 1 : -1))
    return filter === "all" ? sorted : sorted.filter((l) => l.source === filter)
  }, [lots, filter])

  const counts = useMemo(() => {
    const c = { all: lots.length, seeded: 0, manual: 0 }
    lots.forEach((l) => (c[l.source] += 1))
    return c
  }, [lots])

  return (
    <Card className="gap-3">
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle className="text-sm font-semibold">Lot register</CardTitle>
          <CardDescription>
            Every record here is immutable once filed — it's the root of the lineage graph (Architecture.md §2).
          </CardDescription>
        </div>
        <AddManualLotDialog />
      </CardHeader>
      <CardContent className="space-y-3">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <TabsList className="h-8">
            <TabsTrigger className="text-xs" value="all">All ({counts.all})</TabsTrigger>
            <TabsTrigger className="text-xs" value="seeded">Seeded ({counts.seeded})</TabsTrigger>
            <TabsTrigger className="text-xs" value="manual">Manual ({counts.manual})</TabsTrigger>
          </TabsList>
        </Tabs>
        <DataTable columns={columns} data={rows} emptyMessage="No purchase records in this state" />
      </CardContent>
    </Card>
  )
}
