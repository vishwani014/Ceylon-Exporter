import { FileText, ScrollText } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatusBadge } from "@/components/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"
import type { DocumentRecord } from "@/types/domain"

export function DocumentsPanel({ documents }: { documents: DocumentRecord[] }) {
  const recent = documents.slice(0, 7)

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Document register</CardTitle>
        <p className="text-xs text-muted-foreground">Versioned, void-not-delete — filed against the lineage.</p>
      </CardHeader>
      <CardContent className="space-y-1">
        {recent.map((doc) => (
          <div key={doc.docId} className="flex items-center gap-3 rounded-md px-1 py-1.5 hover:bg-muted/50">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
              {doc.type === "release_doc" ? <ScrollText className="size-3.5" /> : <FileText className="size-3.5" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">{doc.title}</p>
              <p className="text-[11px] text-muted-foreground">
                v{doc.version} · filed {formatDate(doc.filedOn)}
              </p>
            </div>
            <StatusBadge status={doc.status} kind="document" />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
