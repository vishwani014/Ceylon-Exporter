# Tea Exporter Platform — Architecture Diagrams

**Companion to:** Tea Exporter Platform — MVP Scope Document (Draft v1.2)
**Scope:** Auction purchase → blending → sale & documentation
**Conventions:** Dashed nodes/edges are Phase 2 or out of MVP scope, shown only to prove the design extends without rework. Paper handoffs are drawn explicitly — they are part of the system boundary, not an omission.

---

## 1. System architecture

Client, NestJS modules, data stores, and the two things sitting outside the system: the deferred auction API and the off-system mixing centre.

```mermaid
flowchart TB
    subgraph EXT["Outside the system"]
        SEED["Mock / seed data generator<br/>randomized lots, shaped like<br/>the expected API payload"]
        AUCTION["Colombo Tea Auction API<br/>real integration — Phase 2"]
        CENTRE["Contracted Mixing Centre<br/><b>no login · no system access</b><br/>works off paper"]
        CUSTOMS["ASYCUDA / TRACES<br/>Phase 3"]
    end

    subgraph CLIENT["Client — browser back office, exporter premises"]
        UI["React + Vite + TypeScript<br/>shadcn/ui on Radix · Tailwind"]
        GRID["TanStack Table<br/>dense inventory &amp; ledger grids"]
        CACHE["TanStack Query<br/>cache · optimistic updates<br/><i>assumes stable connection</i>"]
        PRINT["Print view<br/>release document"]
        QUEUE["Variance review queue<br/>out-of-tolerance batches"]
    end

    subgraph API["Backend — NestJS · TypeScript"]
        AUTHM["Auth &amp; RBAC<br/>exporter staff · admin only"]

        subgraph SPINE["Lineage core"]
            INTAKE["Purchase Intake<br/>seeded lots + manual entry<br/>— one record shape"]
            BULK["Bulk Inventory<br/>available / reserved / consumed"]
            REL["Blending — Release<br/>locks component lots<br/>draws down bulk"]
            RET["Blending — Returns<br/>one or many delivery events<br/>finished · excess · loss"]
            VAR["Variance &amp; Settlement<br/>tolerance check<br/>partial-payment adjustment"]
            FIN["Finished Inventory"]
        end

        subgraph COMM["Commercial"]
            CUST["Customers"]
            ORDERS["Sales Orders &amp; Contracts<br/>reserve from stock on hand"]
            PACK["Packaging Procurement<br/>catalogue · suppliers · POs"]
            MIX["Mixing-Centre Contracts<br/><i>reference-only · rate<br/>+ tolerance threshold</i>"]
        end

        subgraph OUT["Outputs"]
            QUAL["Quality Reports<br/>inherited lot quality + sampling"]
            DOCS["Document Register<br/>quality reports + release docs<br/>versioned · void-not-delete"]
            COST["Costing &amp; Margin<br/>purchase + blending net of<br/>deduction + packaging"]
            EXPDOC["Export Docs<br/>CUSDEC · EUDR DDS"]
        end
    end

    subgraph DATA["Data &amp; Infrastructure"]
        PG[("PostgreSQL<br/>lineage graph · recursive CTE<br/>Prisma ORM")]
        S3[("S3 / MinIO<br/>versioned document blobs")]
        REDIS[("Redis + BullMQ<br/>costing roll-ups · report gen<br/>· auction sync in Phase 2")]
    end

    SEED -->|"seeds AuctionLot records"| INTAKE
    AUCTION -.->|"Phase 2 — same record shape"| INTAKE
    UI --- GRID
    UI --- CACHE
    UI --- PRINT
    UI --- QUEUE
    CACHE -->|"REST / tRPC · shared TS types"| AUTHM

    AUTHM --> SPINE
    AUTHM --> COMM
    AUTHM --> OUT

    INTAKE --> BULK
    BULK -->|"drawn down at release"| REL
    REL --> PRINT
    REL -->|"files release doc"| DOCS
    PRINT ==>|"paper release doc"| CENTRE
    CENTRE ==>|"paper return docs —<br/>re-keyed per delivery"| RET
    RET -->|"finished qty"| FIN
    RET -->|"excess bulk returned"| BULK
    RET -->|"on final return"| VAR
    REL -->|"cancel before any return:<br/>reverse draw-down, void doc"| BULK
    MIX -->|"rate + tolerance"| VAR
    VAR --> QUEUE
    VAR -->|"settled cost"| COST
    ORDERS -->|"reserves"| FIN
    ORDERS --> CUST
    ORDERS -.->|"shortfall is one trigger,<br/>not the only one"| REL
    RET -->|"draws packaging"| PACK

    RET --> QUAL
    QUAL --> DOCS
    SPINE --> COST
    COMM --> COST
    DOCS -.->|"Phase 2 — same register"| EXPDOC
    EXPDOC -.-> CUSTOMS

    SPINE --> PG
    COMM --> PG
    OUT --> PG
    DOCS --> S3
    COST --> REDIS
    QUAL --> REDIS

    classDef future stroke-dasharray: 5 5,opacity:0.6
    classDef paper stroke-width:2px,stroke-dasharray: 2 2
    class CUSTOMS,EXPDOC,AUCTION future
    class CENTRE paper
```

---

## 2. The lot-lineage spine

The chain every module reads from. Note where it is written: the lineage link is created at **release**, before any output quantity is known.

```mermaid
flowchart LR
    LOT["Auction Lot<br/><i>immutable · seeded for MVP</i>"]
    BATCH["Blend Batch<br/><i>lots locked at release,<br/>output accrues across returns</i>"]
    SKU["Finished SKU<br/><i>named, sellable</i>"]
    ORDER["Sales Order<br/><i>reserves stock on hand</i>"]
    SHIP["Shipment<br/><i>dispatch</i>"]

    LOT --> BATCH --> SKU --> ORDER --> SHIP

    INV["Inventory<br/>bulk · finished · packaging"]
    QR["Quality Reports<br/>inherit component-lot quality"]
    CST["Costing<br/>settled blending cost + loss"]
    DDS["Export / DDS docs<br/>resolve shipment → source lots"]

    LOT -.reads.-> INV
    BATCH -.reads.-> QR
    SKU -.reads.-> CST
    SHIP -.reads.-> DDS

    classDef future stroke-dasharray: 5 5,opacity:0.6
    class DDS future
```

---

## 3. Blend batch lifecycle

The release/return round-trip is the most load-bearing mechanic in the design. A batch is an open commitment for as long as the tea is physically at the mixing centre — and it may come back in pieces.

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Released: release document issued
    Released --> Cancelled: issued in error<br/>no returns recorded
    Released --> PartiallyReturned: first of several deliveries
    PartiallyReturned --> PartiallyReturned: further deliveries
    Released --> Closed: single, final return
    PartiallyReturned --> Closed: delivery marked final
    Cancelled --> [*]
    Closed --> [*]

    note right of Draft
        SKU/recipe, specific lots and
        quantities, contracted centre.
        Nothing has moved yet.
    end note

    note right of Released
        Bulk drawn down NOW. Component lots
        locked — lineage exists with output
        still unknown. Paper doc printed.
    end note

    note right of Cancelled
        Draw-down reversed in full,
        lots back to available.
        Release doc VOIDED, not deleted.
        Unavailable once any return exists.
    end note

    note right of Closed
        Finished → finished inventory.
        Excess → back to available bulk.
        Declared loss recorded with reason.
        Variance computed here.
    end note
```

---

## 4. Variance disposition on closure

Runs once, at batch closure. Governs payment only — finished stock enters inventory regardless of whether the paperwork reconciles.

```mermaid
flowchart TB
    CLOSE["Batch closes<br/>final return entered"]
    CALC["Compute unexplained variance<br/><b>released − finished − excess − declared loss</b>"]
    TEST{"Variance % of released<br/>vs contract tolerance<br/>threshold"}
    SILENT["<b>Within tolerance</b><br/>closes silently · no flag<br/>payable = contracted rate"]
    FLAG["<b>Outside tolerance</b><br/>flagged to variance review queue<br/>does not settle automatically"]
    REVIEW{"Reviewer<br/>decision"}
    ACCEPT["Accept in full<br/>payable = contracted rate"]
    PARTIAL["<b>Partial payment</b><br/>deduction recorded on batch<br/>with reviewer + reason"]
    COST["Costing roll-up<br/>settled blending cost<br/>+ purchase cost of declared loss"]
    STOCK["Finished stock enters inventory<br/><i>on closure, unconditionally</i>"]

    CLOSE --> STOCK
    CLOSE --> CALC --> TEST
    TEST -->|"≤ threshold"| SILENT
    TEST -->|"> threshold"| FLAG
    FLAG --> REVIEW
    REVIEW --> ACCEPT
    REVIEW --> PARTIAL
    SILENT --> COST
    ACCEPT --> COST
    PARTIAL --> COST

    classDef note fill:none,stroke-dasharray: 3 3
    class STOCK note
```

Thresholds are configurable per mixing-centre contract, with a system-wide default — deliberately left unset here, to be calibrated against real return data during exporter validation.

---

## 5. Data model

Entities and cardinalities per §6, with `BatchReturn` as a child of `BlendBatch` so multi-delivery returns and declared losses each carry their own audit row.

```mermaid
erDiagram
    AuctionLot ||--|| BulkInventoryItem : "stock state of"
    AuctionLot }o--o{ BlendBatch : "released into"
    BlendRecipe ||--o{ BlendBatch : "template for"
    BlendProduct ||--o{ BlendRecipe : "composed by"
    BlendBatch ||--o{ BatchReturn : "receives"
    BatchReturn ||--o| FinishedInventoryItem : "adds stock"
    MixingCentreContract ||--o{ BlendBatch : "sent to"
    BlendProduct ||--o{ SalesOrder : "ordered as"
    Customer ||--o{ SalesOrder : "places"
    SalesOrder }o--o{ FinishedInventoryItem : "reserves"
    BlendBatch ||--o{ QualityReport : "reported on"
    QualityReport ||--|| Document : "filed as"
    BlendBatch ||--o| Document : "release doc"
    PackagingSupplier ||--o{ PackagingPO : "supplies via"
    PackagingPO ||--o{ PackagingItem : "receives"
    PackagingItem }o--o{ BlendBatch : "packed into"
    SalesOrder ||--|| CostRollup : "rolls up to"

    AuctionLot {
        string lotRef PK
        string source "seeded|manual"
        string seller
        string grade
        string district
        decimal quantityKg
        decimal price
        json qualityAttributes
        string certificationStatus
    }
    BulkInventoryItem {
        string status "available|reserved|consumed"
        string warehouseLocation
        decimal remainingKg
    }
    BlendProduct {
        string skuCode PK
        string name
        json targetSpec
        string destinationMarket
    }
    BlendRecipe {
        json lotTypeProportions
    }
    BlendBatch {
        string batchId PK
        string status "draft|released|partially_returned|closed|cancelled"
        json releasedLots "lots + qty, locked at release"
        decimal releasedKg
        date releasedOn
        decimal totalFinishedKg "sum of returns"
        decimal totalExcessBulkKg "sum of returns"
        decimal totalDeclaredLossKg "sum of returns"
        decimal unexplainedVarianceKg "derived at closure"
        decimal unexplainedVariancePct "derived at closure"
        string varianceDisposition "within_tolerance|under_review|accepted_full|settled_partial"
        decimal payableAdjustment "deduction, if partial"
        string adjustmentReason
        string reviewedBy
        date closedOn
        string cancelledReason
    }
    BatchReturn {
        string returnId PK
        date receivedOn
        string deliveryNoteRef "paper doc from centre"
        decimal finishedKg
        decimal excessBulkKg
        decimal declaredLossKg
        string lossReason "transit|processing|other"
        boolean isFinal "closes the batch"
        string enteredBy
    }
    FinishedInventoryItem {
        decimal remainingKg
        string status
    }
    MixingCentreContract {
        string centreName PK
        decimal capacity
        decimal ratePerKg
        decimal varianceTolerancePct "default applies if unset"
        date validUntil
        string access "reference-only, no login"
    }
    Customer {
        string name PK
        string market
        json requirements
    }
    SalesOrder {
        string orderRef PK
        decimal quantityKg
        decimal price
        date deliveryDate
        string incoterms
    }
    QualityReport {
        json inheritedAttributes
        json postBlendSampling
        int version
    }
    Document {
        string type "quality_report|release_doc"
        string status "active|void"
        int version
        string storageKey
    }
    CostRollup {
        decimal purchaseCost
        decimal blendingCostSettled "net of deduction"
        decimal declaredLossCost
        decimal packagingCost
        decimal margin
    }
```

---

## 6. Operational flow — release, multi-delivery return, and parallel selling

Production and selling run as two loops in parallel, per §5 and the resolved assumption in §7. The mixing centre is drawn as an actor because the paper round-trip is where the system loses and regains control of the stock.

```mermaid
sequenceDiagram
    autonumber
    actor U as Exporter staff
    participant B as Bulk Inventory
    participant BA as Blend Batch
    participant M as Mixing Centre (paper)
    participant F as Finished Inventory
    participant V as Variance & Settlement
    participant D as Document Register
    participant O as Sales Order

    Note over B: Lots seeded from mock generator<br/>(real auction API deferred to Phase 2)

    rect rgb(240, 240, 240)
        Note over U,V: Production loop — runs ahead of and alongside demand
        U->>BA: create release: SKU/recipe + lots + centre
        BA->>B: draw down released lots
        BA->>BA: lock component lots + proportions (lineage written)
        BA->>D: file printable release document
        BA-->>M: paper release doc + physical tea

        alt release issued in error, no returns yet
            U->>BA: cancel release
            BA->>B: reverse draw-down, lots available again
            BA->>D: void release document (retained)
        else normal path
            loop one or more deliveries
                M-->>U: paper return doc: finished + excess + any loss
                U->>BA: enter return event
                BA->>F: add finished stock
                BA->>B: return excess bulk to available
            end
            U->>BA: mark final delivery
            BA->>V: close batch, compute variance
            alt within contract tolerance
                V-->>V: settle silently at contracted rate
            else outside tolerance
                V-->>U: flag to variance review queue
                U->>V: accept in full, or apply partial payment
            end
        end
    end

    rect rgb(240, 240, 240)
        Note over U,O: Selling loop — parallel, not sequential
        O->>F: order reserves stock on hand
        alt stock short against order book
            O-->>U: signal to start another release cycle
        end
        F->>D: quality report filed against lineage
        O->>F: dispatch against order
    end
```

---

## 7. Build sequence

```mermaid
flowchart LR
    S1["1 · Spine<br/>Seeded lot intake + Bulk<br/>inventory + lineage model"]
    S2["2 · Blend loop<br/>SKU/recipe + release/return,<br/>multi-delivery, variance,<br/>cancellation + Finished inventory"]
    S3["3 · Sell loop<br/>Customer + Sales order<br/>+ reservation/fulfilment"]
    S4["4 · Support<br/>Packaging procurement<br/>+ Mixing-centre records"]
    S5["5 · Outputs<br/>Quality reports + Document<br/>register + Costing"]
    S6["6 · Phase 2<br/>Real auction API, then export<br/>/customs docs, then DDS"]

    S1 --> S2 --> S3 --> S4 --> S5 -.-> S6

    classDef future stroke-dasharray: 5 5,opacity:0.6
    class S6 future
```

---

## Notes and remaining decisions

**Resolved in this revision:**

- Variance is explicit, tolerance-checked per contract, and out-of-tolerance batches settle via partial payment — with stock entry deliberately decoupled from payment review.
- Batch lifecycle covers cancellation-before-return, multi-delivery returns, and transit loss as a declared loss with a reason code.
- Release documents are generated as printable artefacts and filed in the register; cancelled ones are voided, not deleted.

**Small things this opens up, worth a decision but not blocking:**

1. **Loss liability isn't attributed.** A `lossReason` of `transit` records *that* tea was lost, not *who wears the cost*. Right now the purchase cost of the loss stays on the batch — meaning the exporter absorbs it in margin. If the contract makes the centre liable for transit loss, that should be a second deduction path alongside the variance adjustment, not folded into it.
2. **Tolerance base.** Threshold is drawn as a percentage of released quantity. A flat percentage may be wrong at both ends — a 2% tolerance on a 50 kg release is 1 kg, which is within normal weighing error. Consider a floor in absolute kg alongside the percentage once you have real return data.
3. **Quality reports on partially-returned batches.** A report can only be meaningful once composition and output are final, so it should be gated on `closed` status. Not stated in the scope doc; worth making explicit before the report module is built.
