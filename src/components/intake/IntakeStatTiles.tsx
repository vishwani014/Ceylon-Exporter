import type { LucideIcon } from "lucide-react"
import { Gavel, PenLine, Scale, ShieldCheck } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { formatKgCompact, formatUsdCompact } from "@/lib/format"
import type { AuctionLot } from "@/types/domain"

function Tile({ icon: Icon, label, value, hint }: { icon: LucideIcon; label: string; value: string; hint?: string }) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 truncate text-xl font-semibold tracking-tight text-foreground">{value}</p>
          {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
        </div>
        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="size-4" />
        </div>
      </CardContent>
    </Card>
  )
}

export function IntakeStatTiles({ lots }: { lots: AuctionLot[] }) {
  const seeded = lots.filter((l) => l.source === "seeded").length
  const manual = lots.filter((l) => l.source === "manual").length
  const totalKg = lots.reduce((s, l) => s + l.quantityKg, 0)
  const totalValue = lots.reduce((s, l) => s + l.quantityKg * l.price, 0)
  const certified = lots.filter((l) => l.certificationStatus === "certified").length
  const certifiedPct = lots.length > 0 ? (certified / lots.length) * 100 : 0

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Tile icon={Gavel} label="Lots on file" value={String(lots.length)} hint={`${seeded} seeded · ${manual} manual`} />
      <Tile icon={Scale} label="Total quantity" value={formatKgCompact(totalKg)} hint="Across all purchase records" />
      <Tile icon={PenLine} label="Purchase value" value={formatUsdCompact(totalValue)} hint="Quantity × auction price" />
      <Tile icon={ShieldCheck} label="Certified share" value={`${certifiedPct.toFixed(0)}%`} hint={`${certified} of ${lots.length} lots`} />
    </div>
  )
}
