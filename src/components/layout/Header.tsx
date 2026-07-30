import { Bell, Search } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-6">
      <div>
        <h1 className="text-sm font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="size-8">
          <Search className="size-4" />
        </Button>
        <Button variant="ghost" size="icon" className="relative size-8">
          <Bell className="size-4" />
          <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-destructive" />
        </Button>
        <div className="ml-2 flex items-center gap-2 rounded-md border border-border px-2 py-1">
          <div className="flex size-6 items-center justify-center rounded-full bg-secondary text-[11px] font-medium text-secondary-foreground">
            SP
          </div>
          <div className="leading-tight">
            <p className="text-xs font-medium text-foreground">S. Perera</p>
            <p className="text-[10px] text-muted-foreground">Exporter staff</p>
          </div>
        </div>
      </div>
    </header>
  )
}
