import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DataTable } from "@/components/dashboard/DataTable"
import { StatusBadge } from "@/components/dashboard/StatusBadge"
import { formatKg, formatUsd } from "@/lib/format"
import type { AuctionLot, BulkInventoryItem } from "@/types/domain"

interface Row {
  lotRef: string
  grade: string
  district: string
  seller: string
  status: BulkInventoryItem["status"]
  warehouseLocation: string
  remainingKg: number
  price: number
}

const columns: ColumnDef<Row, any>[] = [
  { accessorKey: "lotRef", header: "Lot ref" },
  { accessorKey: "grade", header: "Grade" },
  { accessorKey: "district", header: "District" },
  { accessorKey: "seller", header: "Seller" },
  { accessorKey: "warehouseLocation", header: "Location" },
  {
    accessorKey: "remainingKg",
    header: "Remaining",
    cell: ({ row }) => formatKg(row.original.remainingKg),
  },
  {
    accessorKey: "price",
    header: "Auction price",
    cell: ({ row }) => formatUsd(row.original.price),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} kind="bulk" />,
  },
]

export function BulkInventoryPanel({
  lots,
  inventory,
}: {
  lots: AuctionLot[]
  inventory: BulkInventoryItem[]
}) {
  const [filter, setFilter] = useState<"all" | BulkInventoryItem["status"]>("available")

  const rows: Row[] = useMemo(() => {
    const lotByRef = new Map(lots.map((l) => [l.lotRef, l]))
    return inventory
      .map((item) => {
        const lot = lotByRef.get(item.lotRef)
        if (!lot) return null
        return {
          lotRef: item.lotRef,
          grade: lot.grade,
          district: lot.district,
          seller: lot.seller,
          status: item.status,
          warehouseLocation: item.warehouseLocation,
          remainingKg: item.remainingKg,
          price: lot.price,
        }
      })
      .filter((r): r is Row => r !== null)
      .filter((r) => filter === "all" || r.status === filter)
      .slice(0, 8)
  }, [lots, inventory, filter])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: inventory.length, available: 0, reserved: 0, consumed: 0 }
    inventory.forEach((i) => (c[i.status] = (c[i.status] ?? 0) + 1))
    return c
  }, [inventory])

  return (
    <Card className="gap-3">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold">Bulk inventory ledger</CardTitle>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <TabsList className="h-8">
            <TabsTrigger className="text-xs" value="available">Available ({counts.available})</TabsTrigger>
            <TabsTrigger className="text-xs" value="reserved">Reserved ({counts.reserved})</TabsTrigger>
            <TabsTrigger className="text-xs" value="consumed">Consumed ({counts.consumed})</TabsTrigger>
            <TabsTrigger className="text-xs" value="all">All ({counts.all})</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        <DataTable columns={columns} data={rows} emptyMessage="No lots in this state" />
      </CardContent>
    </Card>
  )
}
