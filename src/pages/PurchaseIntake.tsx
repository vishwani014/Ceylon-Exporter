import { AppShell } from "@/components/layout/AppShell"
import { IntakeStatTiles } from "@/components/intake/IntakeStatTiles"
import { LotRegisterTable } from "@/components/intake/LotRegisterTable"
import { Skeleton } from "@/components/ui/skeleton"
import { useDashboardSnapshot } from "@/lib/queries"

function IntakeSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[84px] rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-lg" />
    </div>
  )
}

export function PurchaseIntake() {
  const { data, isPending, isError } = useDashboardSnapshot()

  return (
    <AppShell title="Purchase Intake" subtitle="Simulated auction feed + manual entry — the root of the lineage graph">
      {isPending && <IntakeSkeleton />}

      {isError && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Couldn't load the lot register.
        </div>
      )}

      {data && (
        <div className="space-y-4">
          <IntakeStatTiles lots={data.auctionLots} />
          <LotRegisterTable lots={data.auctionLots} />
        </div>
      )}
    </AppShell>
  )
}
