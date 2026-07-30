import { AppShell } from "@/components/layout/AppShell"
import { StatTiles } from "@/components/dashboard/StatTiles"
import { BatchesPanel } from "@/components/dashboard/BatchesPanel"
import { VarianceQueue } from "@/components/dashboard/VarianceQueue"
import { BulkInventoryPanel } from "@/components/dashboard/BulkInventoryPanel"
import { SalesOrderPanel } from "@/components/dashboard/SalesOrderPanel"
import { DocumentsPanel } from "@/components/dashboard/DocumentsPanel"
import { CostingPanel } from "@/components/dashboard/CostingPanel"
import { Skeleton } from "@/components/ui/skeleton"
import { useDashboardSnapshot } from "@/lib/queries"

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[84px] rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Skeleton className="h-80 rounded-lg xl:col-span-2" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
    </div>
  )
}

export function Dashboard() {
  const { data, isPending, isError } = useDashboardSnapshot()

  return (
    <AppShell title="Dashboard" subtitle="Auction purchase → blending → sale & documentation">
      {isPending && <DashboardSkeleton />}

      {isError && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Couldn't load the dashboard snapshot.
        </div>
      )}

      {data && (
        <div className="space-y-4">
          <StatTiles snapshot={data} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="space-y-4 xl:col-span-2">
              <BatchesPanel batches={data.batches} />
              <BulkInventoryPanel lots={data.auctionLots} inventory={data.bulkInventory} />
            </div>
            <div className="space-y-4">
              <VarianceQueue batches={data.batches} />
              <SalesOrderPanel orders={data.salesOrders} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <CostingPanel trend={data.costTrend} rollups={data.costRollups} />
            </div>
            <DocumentsPanel documents={data.documents} />
          </div>
        </div>
      )}
    </AppShell>
  )
}
