import type {
  AuctionLot,
  BatchReturn,
  BatchStatus,
  BlendBatch,
  BlendProduct,
  BulkInventoryItem,
  Customer,
  DashboardSnapshot,
  DocumentRecord,
  FinishedInventoryItem,
  MixingCentreContract,
  SalesOrder,
} from "@/types/domain"

// Seeded PRNG so the "randomized lots, shaped like the expected API payload"
// (Architecture.md §1) stay stable across re-renders within a session.
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(19740)
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]
const int = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1))
const num = (min: number, max: number, decimals = 1) => {
  const v = min + rand() * (max - min)
  return Math.round(v * 10 ** decimals) / 10 ** decimals
}
const daysAgo = (n: number) => {
  const d = new Date(2026, 6, 30)
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}
const daysFromNow = (n: number) => {
  const d = new Date(2026, 6, 30)
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

export const SELLERS = [
  "Kelani Valley Factory",
  "Uva Highlands Estate",
  "Dimbula Green Leaf Co.",
  "Nuwara Eliya Gardens",
  "Ruhuna Low Grown Ltd",
  "Kandy Hill Estate",
]
export const DISTRICTS = ["Nuwara Eliya", "Uva", "Dimbula", "Kandy", "Ruhuna", "Sabaragamuwa"]
export const GRADES = ["BOP", "BOPF", "FBOP", "OP", "PEKOE", "DUST1"]
export const CUP_CHARACTERISTICS = ["Bright, brisk", "Full-bodied", "Malty", "Light, delicate"]
export const LIQUOR_COLORS = ["Coppery", "Deep red", "Golden", "Amber"]
export const CERTIFICATION_STATUSES = ["certified", "pending", "none"] as const
export const WAREHOUSES = ["Warehouse A", "Warehouse B", "Colombo Bond Store"]
const CENTRES = ["Kotagala Blending Works", "Hatton Mixing Centre", "Talawakelle Block 3"]
const MARKETS = ["Iraq", "Russia", "UK", "UAE", "Turkey", "Chile"]
const CUSTOMERS = [
  "Al-Rasheed Trading Co.",
  "Volga Tea Importers",
  "Britannia Blends Ltd",
  "Gulf Horizon FZE",
  "Istanbul Leaf Traders",
  "Andes Beverage SA",
]

function buildAuctionLots(count: number): AuctionLot[] {
  return Array.from({ length: count }, (_, i) => ({
    lotRef: `L-${2026000 + i}`,
    source: i % 11 === 0 ? "manual" : "seeded",
    seller: pick(SELLERS),
    grade: pick(GRADES),
    district: pick(DISTRICTS),
    quantityKg: int(80, 650),
    price: num(420, 980, 2),
    qualityAttributes: {
      cupCharacteristics: pick(CUP_CHARACTERISTICS),
      liquorColor: pick(LIQUOR_COLORS),
    },
    certificationStatus: pick(["certified", "certified", "pending", "none"]),
    purchasedOn: daysAgo(int(2, 75)),
  }))
}

function buildBulkInventory(lots: AuctionLot[], batches: BlendBatch[]): BulkInventoryItem[] {
  const consumedLots = new Set(batches.flatMap((b) => b.releasedLots.map((l) => l.lotRef)))
  return lots.map((lot) => {
    const consumed = consumedLots.has(lot.lotRef)
    const status = consumed ? (rand() < 0.5 ? "consumed" : "reserved") : "available"
    const remainingKg = status === "consumed" ? 0 : status === "reserved" ? lot.quantityKg : lot.quantityKg
    return {
      lotRef: lot.lotRef,
      status,
      warehouseLocation: pick(WAREHOUSES),
      remainingKg,
    }
  })
}

const PRODUCTS: BlendProduct[] = [
  { skuCode: "SKU-CTC-01", name: "Ceylon Gold CTC", destinationMarket: "Iraq", targetGrade: "BOP" },
  { skuCode: "SKU-OP-02", name: "Highland Orange Pekoe", destinationMarket: "UK", targetGrade: "OP" },
  { skuCode: "SKU-DUST-03", name: "Ruhuna Dust Blend", destinationMarket: "Turkey", targetGrade: "DUST1" },
  { skuCode: "SKU-FBOP-04", name: "Nuwara Mist FBOP", destinationMarket: "UAE", targetGrade: "FBOP" },
]

function buildBatches(lots: AuctionLot[]): BlendBatch[] {
  const statuses: BatchStatus[] = [
    "released",
    "released",
    "partially_returned",
    "partially_returned",
    "closed",
    "closed",
    "closed",
    "closed",
    "closed",
    "cancelled",
    "draft",
  ]

  let lotCursor = 0
  return statuses.map((status, i) => {
    const batchId = `B-${1040 + i}`
    const lotCount = int(2, 4)
    const releasedLots = Array.from({ length: lotCount }, () => {
      const lot = lots[lotCursor % lots.length]
      lotCursor++
      return { lotRef: lot.lotRef, quantityKg: int(60, 300) }
    })
    const releasedKg = releasedLots.reduce((s, l) => s + l.quantityKg, 0)
    const centreName = pick(CENTRES)
    const skuCode = pick(PRODUCTS).skuCode

    const base: BlendBatch = {
      batchId,
      skuCode,
      centreName,
      status,
      releasedLots,
      releasedKg,
      releasedOn: daysAgo(int(3, 60)),
      totalFinishedKg: 0,
      totalExcessBulkKg: 0,
      totalDeclaredLossKg: 0,
      unexplainedVarianceKg: null,
      unexplainedVariancePct: null,
      varianceDisposition: "not_applicable",
      payableAdjustment: null,
      adjustmentReason: null,
      reviewedBy: null,
      closedOn: null,
      cancelledReason: null,
      returns: [],
    }

    if (status === "cancelled") {
      base.cancelledReason = "Release issued in error — wrong recipe selected"
      return base
    }
    if (status === "draft") {
      return base
    }

    const deliveries = status === "released" ? 0 : status === "partially_returned" ? int(1, 2) : int(1, 3)
    let finished = 0
    let excess = 0
    let loss = 0
    const returns: BatchReturn[] = []
    for (let d = 0; d < deliveries; d++) {
      const isFinal = status === "closed" && d === deliveries - 1
      const fin = num(releasedKg * 0.55, releasedKg * 0.75, 1) / Math.max(deliveries, 1)
      const exc = num(0, releasedKg * 0.08, 1) / Math.max(deliveries, 1)
      const lossKg = isFinal ? num(0, releasedKg * 0.04, 1) : 0
      finished += fin
      excess += exc
      loss += lossKg
      returns.push({
        returnId: `${batchId}-R${d + 1}`,
        batchId,
        receivedOn: daysAgo(int(1, 40)),
        deliveryNoteRef: `DN-${int(10000, 99999)}`,
        finishedKg: Math.round(fin * 10) / 10,
        excessBulkKg: Math.round(exc * 10) / 10,
        declaredLossKg: Math.round(lossKg * 10) / 10,
        lossReason: lossKg > 0 ? pick(["transit", "processing", "other"]) : null,
        isFinal,
        enteredBy: pick(["S. Perera", "N. Fernando", "R. Wickrama"]),
      })
    }

    base.returns = returns
    base.totalFinishedKg = Math.round(finished * 10) / 10
    base.totalExcessBulkKg = Math.round(excess * 10) / 10
    base.totalDeclaredLossKg = Math.round(loss * 10) / 10

    if (status === "closed") {
      const variance = releasedKg - (finished + excess + loss)
      const variancePct = (variance / releasedKg) * 100
      base.unexplainedVarianceKg = Math.round(variance * 10) / 10
      base.unexplainedVariancePct = Math.round(variancePct * 10) / 10
      base.closedOn = returns[returns.length - 1]?.receivedOn ?? daysAgo(1)
      const tolerance = 6
      if (Math.abs(variancePct) <= tolerance) {
        base.varianceDisposition = "within_tolerance"
      } else {
        const roll = rand()
        if (roll < 0.5) {
          base.varianceDisposition = "under_review"
        } else if (roll < 0.75) {
          base.varianceDisposition = "accepted_full"
          base.reviewedBy = "A. Jayasuriya"
        } else {
          base.varianceDisposition = "settled_partial"
          base.payableAdjustment = Math.round(releasedKg * 0.35 * 100) / 100
          base.adjustmentReason = "Excess unexplained loss beyond contracted tolerance"
          base.reviewedBy = "A. Jayasuriya"
        }
      }
    }

    return base
  })
}

function buildFinishedInventory(batches: BlendBatch[]): FinishedInventoryItem[] {
  return batches
    .filter((b) => b.totalFinishedKg > 0)
    .map((b) => ({
      skuCode: b.skuCode,
      batchId: b.batchId,
      remainingKg: Math.round(b.totalFinishedKg * num(0.3, 1, 2)),
      status: pick(["available", "available", "reserved"]),
    }))
}

function buildCentres(): MixingCentreContract[] {
  return CENTRES.map((centreName) => ({
    centreName,
    capacityKg: int(2000, 6000),
    ratePerKg: num(18, 32, 2),
    varianceTolerancePct: pick([5, 6, 8]),
    validUntil: daysFromNow(int(60, 300)),
    utilisationPct: int(35, 92),
  }))
}

function buildCustomers(): Customer[] {
  return CUSTOMERS.map((name) => ({ name, market: pick(MARKETS) }))
}

function buildSalesOrders(customers: Customer[]): SalesOrder[] {
  const statuses: SalesOrder["status"][] = [
    "reserved",
    "reserved",
    "partially_fulfilled",
    "fulfilled",
    "fulfilled",
    "at_risk",
    "at_risk",
  ]
  return statuses.map((status, i) => {
    const quantityKg = int(500, 3000)
    return {
      orderRef: `SO-${5200 + i}`,
      customerName: pick(customers).name,
      skuCode: pick(PRODUCTS).skuCode,
      quantityKg,
      price: num(4.2, 9.8, 2),
      deliveryDate: daysFromNow(int(-5, 45)),
      incoterms: pick(["FOB Colombo", "CIF", "CFR"]),
      status,
      reservedKg: status === "fulfilled" ? quantityKg : Math.round(quantityKg * num(0.2, 0.95, 2)),
    }
  })
}

function buildDocuments(batches: BlendBatch[]): DocumentRecord[] {
  const docs: DocumentRecord[] = []
  batches.forEach((b, i) => {
    if (b.status !== "draft") {
      docs.push({
        docId: `DOC-${3000 + i * 2}`,
        type: "release_doc",
        status: b.status === "cancelled" ? "void" : "active",
        version: 1,
        refId: b.batchId,
        filedOn: b.releasedOn,
        title: `Release document — ${b.batchId}`,
      })
    }
    if (b.status === "closed") {
      docs.push({
        docId: `DOC-${3000 + i * 2 + 1}`,
        type: "quality_report",
        status: "active",
        version: 1,
        refId: b.batchId,
        filedOn: b.closedOn ?? b.releasedOn,
        title: `Quality report — ${b.skuCode} / ${b.batchId}`,
      })
    }
  })
  return docs.sort((a, b) => (a.filedOn < b.filedOn ? 1 : -1))
}

function buildCostRollups(batches: BlendBatch[]): { skuCode: string; purchaseCost: number; blendingCostSettled: number; declaredLossCost: number; packagingCost: number; revenue: number; margin: number }[] {
  const bySku = new Map<string, BlendBatch[]>()
  batches
    .filter((b) => b.status === "closed")
    .forEach((b) => {
      const arr = bySku.get(b.skuCode) ?? []
      arr.push(b)
      bySku.set(b.skuCode, arr)
    })

  return PRODUCTS.map((p) => {
    const batchesForSku = bySku.get(p.skuCode) ?? []
    // Purchase cost attaches only to kg that became product or declared loss — excess
    // bulk returns to inventory as an asset, not a cost of this batch (Architecture.md §4).
    const purchaseCost = batchesForSku.reduce((s, b) => s + b.totalFinishedKg * num(5, 7.5, 2), 0)
    const blendingCostSettled = batchesForSku.reduce((s, b) => {
      const centre = CENTRES.includes(b.centreName) ? b.centreName : CENTRES[0]
      const rate = centre ? num(2, 3.5, 2) : 2.5
      const gross = b.releasedKg * rate
      return s + (b.payableAdjustment ? gross - b.payableAdjustment : gross)
    }, 0)
    const declaredLossCost = batchesForSku.reduce((s, b) => s + b.totalDeclaredLossKg * num(5, 7.5, 2), 0)
    const packagingCost = batchesForSku.reduce((s, b) => s + b.totalFinishedKg * num(1.5, 2.5, 2), 0)
    const revenue = batchesForSku.reduce((s, b) => s + b.totalFinishedKg * num(13, 20, 2), 0)
    const margin = revenue - purchaseCost - blendingCostSettled - declaredLossCost - packagingCost
    return {
      skuCode: p.skuCode,
      purchaseCost: Math.round(purchaseCost),
      blendingCostSettled: Math.round(blendingCostSettled),
      declaredLossCost: Math.round(declaredLossCost),
      packagingCost: Math.round(packagingCost),
      revenue: Math.round(revenue),
      margin: Math.round(margin),
    }
  })
}

function buildCostTrend() {
  const months = ["Feb", "Mar", "Apr", "May", "Jun", "Jul"]
  let revenue = 42000
  let cost = 34000
  return months.map((month) => {
    revenue += int(-3000, 6000)
    cost += int(-2000, 4500)
    return {
      month,
      revenue: Math.round(revenue),
      cost: Math.round(cost),
      margin: Math.round(revenue - cost),
    }
  })
}

let cached: DashboardSnapshot | null = null

export function getDashboardSnapshot(): DashboardSnapshot {
  if (cached) return cached

  const auctionLots = buildAuctionLots(42)
  const batches = buildBatches(auctionLots)
  const bulkInventory = buildBulkInventory(auctionLots, batches)
  const finishedInventory = buildFinishedInventory(batches)
  const centres = buildCentres()
  const customers = buildCustomers()
  const salesOrders = buildSalesOrders(customers)
  const documents = buildDocuments(batches)
  const costRollups = buildCostRollups(batches)
  const costTrend = buildCostTrend()

  cached = {
    auctionLots,
    bulkInventory,
    products: PRODUCTS,
    batches,
    finishedInventory,
    centres,
    customers,
    salesOrders,
    documents,
    costRollups,
    costTrend,
  }
  return cached
}

// Manual entry fallback for lots bought outside the (future) auction API path —
// MVP-Scope.md §3.1. Same AuctionLot record shape as the seeded/mocked lots, so
// downstream inventory/blending/costing needs no rework once the real API lands.
export interface ManualLotInput {
  lotRef?: string
  seller: string
  grade: string
  district: string
  quantityKg: number
  price: number
  cupCharacteristics: string
  liquorColor: string
  certificationStatus: AuctionLot["certificationStatus"]
  warehouseLocation: string
}

let manualLotSeq = 1

export function addManualLot(input: ManualLotInput): AuctionLot {
  const snapshot = getDashboardSnapshot()
  const lotRef = input.lotRef?.trim() || `L-M-${String(manualLotSeq++).padStart(4, "0")}`

  const lot: AuctionLot = {
    lotRef,
    source: "manual",
    seller: input.seller,
    grade: input.grade,
    district: input.district,
    quantityKg: input.quantityKg,
    price: input.price,
    qualityAttributes: {
      cupCharacteristics: input.cupCharacteristics,
      liquorColor: input.liquorColor,
    },
    certificationStatus: input.certificationStatus,
    purchasedOn: new Date().toISOString().slice(0, 10),
  }

  const bulkItem: BulkInventoryItem = {
    lotRef,
    status: "available",
    warehouseLocation: input.warehouseLocation,
    remainingKg: input.quantityKg,
  }

  cached = {
    ...snapshot,
    auctionLots: [lot, ...snapshot.auctionLots],
    bulkInventory: [bulkItem, ...snapshot.bulkInventory],
  }

  return lot
}
