// Domain types mirroring the lineage spine in Architecture.md §5 and MVP-Scope.md §6.
// AuctionLot -> BlendBatch -> BlendProduct(SKU) -> SalesOrder -> Shipment

export type BulkStatus = "available" | "reserved" | "consumed"

export interface AuctionLot {
  lotRef: string
  source: "seeded" | "manual"
  seller: string
  grade: string
  district: string
  quantityKg: number
  price: number
  qualityAttributes: {
    cupCharacteristics: string
    liquorColor: string
  }
  certificationStatus: "certified" | "pending" | "none"
  purchasedOn: string
}

export interface BulkInventoryItem {
  lotRef: string
  status: BulkStatus
  warehouseLocation: string
  remainingKg: number
}

export interface BlendProduct {
  skuCode: string
  name: string
  destinationMarket: string
  targetGrade: string
}

export type BatchStatus =
  | "draft"
  | "released"
  | "partially_returned"
  | "closed"
  | "cancelled"

export type VarianceDisposition =
  | "not_applicable"
  | "within_tolerance"
  | "under_review"
  | "accepted_full"
  | "settled_partial"

export interface BatchReturn {
  returnId: string
  batchId: string
  receivedOn: string
  deliveryNoteRef: string
  finishedKg: number
  excessBulkKg: number
  declaredLossKg: number
  lossReason: "transit" | "processing" | "other" | null
  isFinal: boolean
  enteredBy: string
}

export interface BlendBatch {
  batchId: string
  skuCode: string
  centreName: string
  status: BatchStatus
  releasedLots: { lotRef: string; quantityKg: number }[]
  releasedKg: number
  releasedOn: string
  totalFinishedKg: number
  totalExcessBulkKg: number
  totalDeclaredLossKg: number
  unexplainedVarianceKg: number | null
  unexplainedVariancePct: number | null
  varianceDisposition: VarianceDisposition
  payableAdjustment: number | null
  adjustmentReason: string | null
  reviewedBy: string | null
  closedOn: string | null
  cancelledReason: string | null
  returns: BatchReturn[]
}

export interface FinishedInventoryItem {
  skuCode: string
  batchId: string
  remainingKg: number
  status: "available" | "reserved" | "consumed"
}

export interface MixingCentreContract {
  centreName: string
  capacityKg: number
  ratePerKg: number
  varianceTolerancePct: number
  validUntil: string
  utilisationPct: number
}

export interface Customer {
  name: string
  market: string
}

export type SalesOrderStatus = "reserved" | "partially_fulfilled" | "fulfilled" | "at_risk"

export interface SalesOrder {
  orderRef: string
  customerName: string
  skuCode: string
  quantityKg: number
  price: number
  deliveryDate: string
  incoterms: string
  status: SalesOrderStatus
  reservedKg: number
}

export type DocumentType = "quality_report" | "release_doc"

export interface DocumentRecord {
  docId: string
  type: DocumentType
  status: "active" | "void"
  version: number
  refId: string
  filedOn: string
  title: string
}

export interface CostRollup {
  skuCode: string
  purchaseCost: number
  blendingCostSettled: number
  declaredLossCost: number
  packagingCost: number
  revenue: number
  margin: number
}

export interface DashboardSnapshot {
  auctionLots: AuctionLot[]
  bulkInventory: BulkInventoryItem[]
  products: BlendProduct[]
  batches: BlendBatch[]
  finishedInventory: FinishedInventoryItem[]
  centres: MixingCentreContract[]
  customers: Customer[]
  salesOrders: SalesOrder[]
  documents: DocumentRecord[]
  costRollups: CostRollup[]
  costTrend: { month: string; revenue: number; cost: number; margin: number }[]
}
