import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatusBadge } from "@/components/dashboard/StatusBadge"
import { formatDate, formatKg } from "@/lib/format"
import type { SalesOrder } from "@/types/domain"

export function SalesOrderPanel({ orders }: { orders: SalesOrder[] }) {
  const sorted = [...orders].sort((a, b) => (a.deliveryDate < b.deliveryDate ? -1 : 1)).slice(0, 6)

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Sales order pipeline</CardTitle>
        <p className="text-xs text-muted-foreground">Reserves finished stock on hand; shortfalls trigger a new release.</p>
      </CardHeader>
      <CardContent className="space-y-2">
        {sorted.map((o) => {
          const pct = Math.min(100, Math.round((o.reservedKg / o.quantityKg) * 100))
          return (
            <div key={o.orderRef} className="rounded-md border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {o.orderRef} · {o.customerName}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {o.skuCode} · {formatKg(o.quantityKg)} · due {formatDate(o.deliveryDate)}
                  </p>
                </div>
                <StatusBadge status={o.status} kind="order" />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">{pct}%</span>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
