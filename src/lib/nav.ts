import type { LucideIcon } from "lucide-react"
import {
  LayoutDashboard,
  Gavel,
  Warehouse,
  FlaskConical,
  PackageCheck,
  Users,
  ClipboardList,
  Boxes,
  Factory,
  FileStack,
  Calculator,
  Satellite,
  FileCheck2,
} from "lucide-react"

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  buildStep: string
  future?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

// Grouped per the build sequence in MVP-Scope.md §8 / Architecture.md §7.
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", path: "/", icon: LayoutDashboard, buildStep: "Live" }],
  },
  {
    label: "1 · Spine",
    items: [
      { label: "Purchase Intake", path: "/intake", icon: Gavel, buildStep: "Live" },
      { label: "Bulk Inventory", path: "/inventory/bulk", icon: Warehouse, buildStep: "Step 1" },
    ],
  },
  {
    label: "2 · Blend loop",
    items: [
      { label: "Blend Batches", path: "/blending/batches", icon: FlaskConical, buildStep: "Step 2" },
      { label: "Finished Inventory", path: "/inventory/finished", icon: PackageCheck, buildStep: "Step 2" },
    ],
  },
  {
    label: "3 · Sell loop",
    items: [
      { label: "Customers", path: "/customers", icon: Users, buildStep: "Step 3" },
      { label: "Sales Orders", path: "/orders", icon: ClipboardList, buildStep: "Step 3" },
    ],
  },
  {
    label: "4 · Support",
    items: [
      { label: "Packaging", path: "/packaging", icon: Boxes, buildStep: "Step 4" },
      { label: "Mixing Centres", path: "/centres", icon: Factory, buildStep: "Step 4" },
    ],
  },
  {
    label: "5 · Outputs",
    items: [
      { label: "Document Register", path: "/documents", icon: FileStack, buildStep: "Step 5" },
      { label: "Costing & Margin", path: "/costing", icon: Calculator, buildStep: "Step 5" },
    ],
  },
  {
    label: "6 · Phase 2",
    items: [
      { label: "Auction API Sync", path: "/phase2/auction", icon: Satellite, buildStep: "Phase 2", future: true },
      { label: "Export / DDS Docs", path: "/phase2/export", icon: FileCheck2, buildStep: "Phase 2", future: true },
    ],
  },
]
