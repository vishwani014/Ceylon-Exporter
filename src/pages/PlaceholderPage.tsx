import { useLocation } from "react-router-dom"
import { Construction } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { NAV_GROUPS } from "@/lib/nav"

export function PlaceholderPage() {
  const { pathname } = useLocation()
  const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.path === pathname)

  return (
    <AppShell title={item?.label ?? "Module"} subtitle="Not yet built">
      <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border py-24 text-center">
        <Construction className="size-8 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">{item?.label ?? "This module"} lands in {item?.buildStep ?? "a later step"}</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Per the build sequence in the MVP scope doc, only the Dashboard is implemented so far. This module is
          wired into the nav to prove the design extends without rework.
        </p>
      </div>
    </AppShell>
  )
}
