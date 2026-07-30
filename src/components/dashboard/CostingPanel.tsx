import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatUsd } from "@/lib/format"
import type { CostRollup } from "@/types/domain"

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium text-popover-foreground">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}</span>
          <span className="ml-auto font-medium tabular-nums text-popover-foreground">{formatUsd(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function CostingPanel({
  trend,
  rollups,
}: {
  trend: { month: string; revenue: number; cost: number; margin: number }[]
  rollups: CostRollup[]
}) {
  const maxMargin = Math.max(...rollups.map((r) => r.margin), 1)

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Costing &amp; margin</CardTitle>
        <p className="text-xs text-muted-foreground">
          Landed cost rolls up purchase + settled blending cost + packaging, net of any variance deduction.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                axisLine={{ stroke: "var(--chart-grid)" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                width={40}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--chart-axis)", strokeDasharray: "3 3" }} />
              <Legend
                wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }}
                iconType="plainline"
              />
              <Line
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="var(--series-revenue)"
                strokeWidth={2}
                dot={{ r: 3, strokeWidth: 2, stroke: "var(--card)" }}
              />
              <Line
                type="monotone"
                dataKey="cost"
                name="Landed cost"
                stroke="var(--series-cost)"
                strokeWidth={2}
                dot={{ r: 3, strokeWidth: 2, stroke: "var(--card)" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Margin by SKU (closed batches)</p>
          <div className="space-y-1.5">
            {rollups.map((r) => (
              <div key={r.skuCode} className="flex items-center gap-2">
                <span className="w-24 shrink-0 truncate text-xs text-foreground">{r.skuCode}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(4, (r.margin / maxMargin) * 100)}%` }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right text-xs font-medium tabular-nums text-foreground">
                  {formatUsd(r.margin)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
