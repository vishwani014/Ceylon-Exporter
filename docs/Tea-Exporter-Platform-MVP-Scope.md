# Tea Exporter Platform — MVP Scope Document

**Domain:** Sri Lankan tea export operations
**Primary user:** Tea exporters (buyers at the Colombo Tea Auction who blend and sell)
**Document status:** Draft v1.2 — for internal alignment and exporter validation
**Scope boundary:** Auction purchase → blending → sale & documentation. Field/plantation data and customs-submission integrations are explicitly out of MVP core.

---

## 1. Problem statement

A Sri Lankan tea exporter buys bulk tea in many small lots at the Colombo auction, blends those lots into a smaller set of sellable products, and sells those products to overseas customers under contracts. Today this entire middle — from *what was bought* to *what was blended* to *what was sold* — is run on spreadsheets and disconnected records.

The consequences:

- **Inventory is unreliable.** Bulk stock, blended stock, and packaging stock live in separate sheets that drift out of sync.
- **Blend records are fragile.** The link between a finished blend and the specific auction lots that went into it is often reconstructed from memory or scattered notes.
- **Quality reports are hard to produce and defend.** A blend's quality derives from its component lots, but that lineage isn't captured systematically, so reports are re-keyed by hand.
- **No single source of truth.** The same lot data is re-entered for inventory, for blend sheets, for quality reports, and for customer paperwork — introducing errors each time.
- **Costing and margin are opaque.** Landed cost per blend and per order requires manual roll-up of purchase, blending, and packaging costs.

The auction side is already digital and exposes an API. The exporter's own back office is not. **This platform occupies that gap.**

---

## 2. Core insight — the lot-lineage spine

Everything in the system rides on one underlying structure: a **lineage graph** that records how purchased auction lots flow into blends, and how blends flow into sales.

```
Auction Lot(s)  →  Blend Batch  →  Finished SKU  →  Sales Order  →  Shipment
   (bulk stock)     (recipe +        (named,          (customer        (dispatch)
                     mass balance)    sellable)         contract)
```

Build this spine once and it powers every listed function:

- **Inventory** reads it to know what bulk and finished stock remains.
- **Quality reports** read it to inherit component-lot quality into the blend.
- **Costing** reads it to roll purchase + blending + packaging cost up to the SKU and order.
- **Future export/DDS documents** (out of MVP) read it to resolve a shipment back to its source lots.

This is the moat: a point tool that only tracks inventory, or only makes blend sheets, doesn't have the connected spine.

---

## 3. In-scope functionality (MVP)

### 3.1 Purchase intake (simulated auction feed for MVP)
- Validated assumption: the auction API exposes full lot data, including quality/origin attributes, at the point of sale. Real API integration is **deferred** — for MVP, purchase intake is populated with representative mock/randomized data shaped like the expected API payload.
- Each lot record includes: seller (plantation/factory), grade, elevation/district, quantity, price, invoice/lot reference, and the **quality attributes** already attached at the point of sale (cup characteristics, grading, certification status, and any plot/origin data supplied by the seller).
- Store each lot as an immutable purchase record — the root of the lineage graph.
- Manual entry fallback for lots bought outside the (future) API path (private/forward purchases) — in the MVP this uses the same record shape as the mocked lots.
- Build intake against this mocked shape now so swapping in the real auction API later (once field mapping is confirmed) requires no rework of downstream inventory, blending, or costing logic.

### 3.2 Bulk inventory tracking
- Live bulk-tea stock ledger, one line per purchased lot.
- Lots are drawn down as they are consumed by blend batches (mass balance).
- Warehouse / mixing-centre location per lot.
- Stock status: available, reserved, consumed.

### 3.3 Blend / SKU definition
- Define a **finished product (SKU)**: name, target spec (grade profile, target cup characteristics, packaging format), destination market intent.
- Define the **blend recipe**: which lots (or lot *types*) in what proportions produce the SKU.
- A recipe is the reusable template; a batch (below) is one execution of it.

### 3.4 Blending work orders / batch execution
The mixing centre is a **detached, contracted external party with no system access** — coordination happens on paper, and the exporter-side user is the only one who touches the system. The work order is modelled as a release/return process rather than a single "execute batch" action: stock leaves on release, comes back across one or more returns, and the batch reconciles on closure.

**Step 1 — Release (system-recorded, at the moment of dispatch to the mixing centre):**
- User creates a **release document** specifying the SKU/recipe being produced and the specific bulk lots (and quantities) being sent to a **contracted mixing centre / block** (see 3.7).
- Creating the release document immediately **draws down bulk inventory** for those lots/quantities and generates a **printable release document** — the paper artefact handed to the mixing centre. The generated document is filed in the document register (3.11), versioned and lineage-linked, since it is the only system record of what physically left the premises.
- This is the moment the batch record is created and its component lots + proportions are locked in → this is the lineage link.

**Step 2 — Return (manually entered, one or more times, as the mixing centre delivers):**
- The mixing centre blends the tea off-system and returns a paper document stating the finished product quantity, plus any **excess raw bulk tea returned unused**.
- The exporter-side user records each delivery as a **return event** against the open batch: finished quantity **produces finished stock** (adds to finished inventory), returned excess bulk is added back to bulk inventory (available again), and any **tea lost in transit or processing** is entered as a declared loss with a reason.
- **A batch may receive multiple return events.** A centre delivering in two or more consignments leaves the batch open and accumulating; the user marks the last delivery as final. Only the final return closes the batch.
- Closing the batch completes the lineage from released lots → actual output, and triggers the variance check below.

**Step 3 — Variance check and settlement (on closure):**
- Released quantity will not equal what comes back: moisture loss, dust and processing waste are normal. The batch therefore records an explicit **variance**:

  `unexplained variance = released kg − (finished kg + excess bulk returned kg + declared loss kg)`

- The variance is compared against the **tolerance threshold** on the mixing-centre contract (3.7), expressed as a percentage of released quantity:
  - **Within tolerance** — the batch closes silently. No user action, no flag. The blending payable is the contracted rate, unadjusted.
  - **Outside tolerance** — the batch closes but is **flagged for review**. It appears in a variance review queue and does not settle automatically.
  - **On review**, the reviewer either accepts the variance in full (contracted rate paid as normal) or applies a **partial payment**: a deduction against the amount payable to the mixing centre, recorded on the batch with the reviewer's identity and a reason. The deduction flows into costing (3.12).
- An out-of-tolerance variance never blocks the finished stock from entering inventory — the tea exists regardless of whether the paperwork reconciles. Review governs payment, not stock.
- Tolerance percentages are **configurable, not hard-coded**, and are to be set against real return data during exporter validation rather than guessed at now.

**Step 4 — Cancellation (release issued in error):**
- A release issued in error can be **cancelled** while the batch is in released state and **no return event has yet been recorded**.
- Cancellation reverses the bulk draw-down in full: released lots return to available at their original quantities, and the batch is marked cancelled rather than deleted.
- The printed release document is **voided, not removed**, from the document register — it was physically handed over, so the record of its existence and voiding is kept.
- Once any return event exists, cancellation is no longer available; the batch must be closed through the normal return path, with unreturned quantity recorded as declared loss.

### 3.5 Finished-goods inventory tracking
- Separate ledger for blended/packed finished stock, by SKU and batch.
- Drawn down as shipments dispatch against sales orders.
- Traceable back through its batch to component lots at all times.

### 3.6 Quality report generation
- Generate a quality report for any batch/SKU.
- Report **inherits** component-lot quality data through the lineage, combined with any post-blend sampling entered by the user.
- Output as a structured, versioned document stored in the document register (3.11).
- This is a defensible report because it's tied to a specific batch and its traceable components.

### 3.7 Mixing-centre / block contract management
- Register contracted mixing centres / blocks (capacity, location, terms, rates).
- Mixing centres are **record-only entities** — they have no login or system access of their own; a centre is simply chosen from a reference field when creating a release document (3.4).
- Contracts are referenced when creating release documents, to attribute rate/cost and to track which centre a batch was sent to.
- Each contract carries its own **blending rate** and **variance tolerance threshold** (as a percentage of released quantity); both drive the variance check and any payable adjustment at batch closure (3.4). A system-wide default threshold applies where a contract does not set one.
- Track contract validity/expiry and utilisation.

### 3.8 Customer management
- Customer records: contact, market/destination, requirements, history.
- Link customers to their contracts and orders.

### 3.9 Sales orders & customer contracts
- Record a customer contract/PO: SKU, quantity, price, delivery date, terms (Incoterms, payment).
- An order **reserves finished inventory** from stock on hand. Blending work orders (3.4) are **not solely reactive to a shortfall on a single order** — production runs as an ongoing, parallel process (validated assumption, see §7) that keeps building finished stock ahead of and alongside demand. A shortfall against a specific order is one trigger for a new release document, but centres may equally be running batches proactively to stay ahead of the order book.
- Packaging procurement (3.10) is driven the same way — either off a specific work order or off ongoing replenishment.
- This order ↔ blend ↔ pack ↔ procure relationship — running in parallel rather than strictly sequentially — is the operational heartbeat linking the modules.

### 3.10 Packaging procurement & inventory
- Packaging item catalogue (tins, bags, cartons, labels) with specs.
- **Supplier management**: vendors, purchase orders, lead times, receipts.
- Packaging inventory ledger, drawn down as batches are packed.
- Third stock ledger alongside bulk and finished.

### 3.11 Document register
- Central, versioned store for all generated documents — **quality reports and release documents** in MVP.
- Every document is filed against its lot / blend / order with the lineage chain intact.
- Documents are **never hard-deleted**. A release document for a cancelled batch (3.4) is marked void and retained, since the paper copy left the building.
- Retrievable and audit-ready.
- **Designed to extend** to export/customs documents in the next phase without rework.

### 3.12 Costing & margin
- Roll up auction purchase cost + blending cost (per contracted rate) + packaging cost.
- Blending cost is net of any **variance deduction** applied at batch closure (3.4, Step 3), so a partially-paid batch rolls up at its actual settled cost rather than the nominal contracted rate.
- Declared losses (transit or processing) carry the purchase cost of the lost tea, which stays attributed to the batch rather than disappearing from the roll-up.
- Landed cost and margin per SKU and per sales order.
- Falls out of the lineage spine with little extra data entry.

---

## 4. Out of scope (MVP) — and why

| Excluded | Reason | Future path |
|---|---|---|
| Field/plantation data capture, farmer apps | Assumed provided via auction API, attached to each lot | N/A — permanent boundary |
| CUSDEC / customs document generation | Adds regulatory complexity; not needed to prove the core | Extends from document register + lineage spine |
| EUDR Due Diligence Statement (DDS) & TRACES submission | Depends on plot-data quality; validate demand first | Same lineage resolves shipment → source lots |
| Direct write-integration to ASYCUDA / TRACES | Prove document *generation* before pursuing write-APIs | Phase 2/3 |
| Live satellite deforestation screening | Not needed for domestic operations | Add when DDS module is built |
| Logistics, freight booking, shipping | Adjacent, not core to the blend-to-sale loop | Later integration |
| Farmer/smallholder payments | Different stakeholder, different problem | Not planned |
| Offline / low-connectivity operation | MVP assumes a stable, always-available internet connection at the exporter's premises | Revisit only if field conditions later demand offline-first support |
| Live auction API integration | Real API field mapping unconfirmed; mock/randomized data proves the lineage spine without blocking on it | Swap in real API sync once fields are confirmed (validated assumption, §7) |
| Mixing-centre system access / portal | Mixing centre is a detached, contracted external party working off paper release/return documents — no login needed for MVP | Consider a lightweight mixing-centre portal if manual reconciliation overhead becomes a bottleneck |
| Payment execution / accounts payable | MVP records the blending payable and any variance deduction (3.4) as costing data only; it does not issue, schedule or reconcile actual payments | Export to accounting, or an AP module, if exporters ask for it |

---

## 5. The operational flow (how the modules connect)

```
1. Purchased lots land in BULK INVENTORY (mock/simulated data for MVP, real auction API deferred; quality data attached)
2. Production runs in parallel with demand: a RELEASE DOCUMENT sends lots to a contracted MIXING CENTRE, consuming BULK LOTS (lineage recorded at release)
3. Mixing centre returns paper results, in ONE OR MORE deliveries  →  user enters each RETURN EVENT: finished stock produced, excess bulk back to inventory, any declared loss. The final delivery closes the batch
3a. On closure, VARIANCE is computed against released quantity — within the contract's tolerance it closes silently; outside it, the batch is flagged for review and may be settled as a PARTIAL PAYMENT to the centre
3b. A release issued in error, with no returns yet recorded, can be CANCELLED — reversing the bulk draw-down and voiding (not deleting) the release document
4. Customer places order (SALES ORDER) against a SKU, reserving available FINISHED STOCK
5. If finished stock is short against the order book, a new release cycle (steps 2–3) is triggered — proactively or reactively
6. Packaging drawn from PACKAGING INVENTORY (replenished via PROCUREMENT)
7. QUALITY REPORT generated from inherited component data + sampling
8. Order fulfilled  →  finished stock dispatched
9. COSTING rolls up across the whole chain
10. All documents filed in the DOCUMENT REGISTER against the lineage
```

---

## 6. Key entities (data model sketch)

- **AuctionLot** — root record; seller, grade, district, qty, price, quality attributes, certification status. Populated via mock/randomized data for MVP (real auction API integration deferred).
- **BulkInventoryItem** — stock state of an AuctionLot (available / reserved / consumed, location).
- **SKU / BlendProduct** — named sellable product with target spec.
- **BlendRecipe** — proportional composition of a SKU (lot types).
- **BlendBatch** — created at release time with exact released lots + proportions + producing mixing centre; accumulates return events; carries status (draft / released / partially returned / closed / cancelled), computed variance, variance disposition, and any payable adjustment.
- **BatchReturn** — one delivery back from the mixing centre against a batch: date, delivery-note reference, finished qty, excess bulk returned, declared loss + reason, and whether it is the final return. A batch has one or many.
- **FinishedInventoryItem** — stock state of a batch's output.
- **MixingCentreContract** — contracted centre/block, terms, blending rate, variance tolerance threshold, validity. Reference-only record; the mixing centre itself has no system login.
- **Customer** — buyer record.
- **SalesOrder / Contract** — commitment: SKU, qty, price, delivery, terms.
- **PackagingItem / PackagingSupplier / PackagingPO** — procurement + packaging stock.
- **QualityReport** — batch-linked, inherits component quality.
- **Document** — versioned, filed against lineage; typed (quality report / release document) and status-tracked (active / void).
- **CostRollup** — derived costing per SKU / order.

---

## 7. Riskiest assumptions — status

1. **The auction API exposes the quality/origin data attached to each lot.** — *Assumed true for now.* No live API integration in MVP; purchase intake (3.1) is populated with representative mock/randomized data shaped like the expected API payload. Real integration is deferred until the actual field mapping is confirmed.
2. **Exporters will trust and adopt a lineage-driven inventory over their existing spreadsheets.** — *Resolved:* production and selling are parallel, ongoing processes — blending keeps supplying both upcoming and in-flight orders rather than waiting on a per-order trigger (reflected in 3.9 and the flow in §5).
3. **Mixing-centre workflow matches reality.** — *Resolved:* the mixing centre is detached from the system entirely. The exporter user records released bulk quantities in-system at the moment a release document is issued (simple stock draw-down); the mixing centre works off that paper document and returns a paper record of finished output plus any excess raw tea returned; the exporter user manually re-enters those return figures. Returns may arrive in multiple deliveries, quantities that do not reconcile are handled by an explicit variance and tolerance check with partial-payment settlement, and a release issued in error can be cancelled before any return. See 3.4 and 3.7.
4. **Quality-report format is acceptable to the exporters' buyers.** — *Resolved:* accepted as-is; no format changes required to 3.6 for MVP.

---

## 8. Suggested build sequence

1. **Spine first:** AuctionLot intake (mock/randomized data, real API deferred) + BulkInventory + lineage model.
2. **Blend loop:** SKU/recipe + BlendBatch release/return workflow (multi-delivery returns, variance + tolerance check, cancellation) + FinishedInventory.
3. **Sell loop:** Customer + SalesOrder + reservation/fulfilment (parallel to ongoing production).
4. **Support modules:** Packaging procurement + MixingCentre contract records (reference-only, no external login).
5. **Outputs:** Quality report generation + Document register + Costing.
6. **(Phase 2)** Real auction API integration; extend document register into export/customs documents, then DDS.

---

## 9. Technology stack

**Delivery model:** browser-based application, built and used like desktop software — a persistent, always-open "back office" screen at the exporter's premises, rather than a page visited occasionally. No native install; runs in a modern browser on a stable internet connection, and works well on a fixed desktop/kiosk-style monitor or laptop. The platform assumes an always-available connection at this stage — offline/low-connectivity operation is out of scope for MVP (see §4).

| Layer | Choice | Why |
|---|---|---|
| **Frontend** | React (Vite) + TypeScript, TanStack Query for data-fetching/caching, TanStack Table for dense inventory/ledger grids | Desktop-app feel needs fast, stateful, data-grid-heavy screens (inventory ledgers, batch composition tables) — React's component model plus TanStack Table/Query is the standard fit for this |
| **UI kit** | Tailwind CSS + a Tailwind-based component library (shadcn/ui on Radix primitives) | Fast to build dense, information-rich forms and tables without a heavy design system; accessible primitives out of the box, fully customizable since components are copied into the codebase rather than pulled in as a black-box dependency |
| **State/data-fetching** | TanStack Query cache + optimistic updates | Keeps dense inventory/ledger screens responsive; no offline queue needed — MVP assumes a stable, always-available connection at the exporter's premises |
| **Backend API** | Node.js (NestJS), REST or tRPC if full-stack TS | A TypeScript backend shares types and validation logic with the React frontend, and NestJS's module/service structure suits a business-logic-heavy back office (lineage rules, mass-balance checks, costing roll-ups) |
| **Database** | PostgreSQL | The lineage graph (lot → batch → SKU → order → shipment) is fundamentally relational with strong integrity constraints (mass balance, immutable purchase records) — Postgres with foreign keys/check constraints models this cleanly. A recursive CTE or an adjacency/closure table handles lineage traversal without needing a graph database |
| **ORM** | Prisma | Pairs naturally with a Node/TypeScript backend; keeps schema, migrations, and typed queries in sync with the shared type layer |
| **File/document storage** | S3-compatible object storage (AWS S3 or local MinIO for on-prem/regulatory comfort) | Quality reports and future customs documents need versioned, durable storage referenced by the document register |
| **Auth** | Auth.js / Keycloak, role-based access (exporter staff, admin) | The mixing centre has no system login (see 3.4/3.7); only exporter-side staff and admins need scoped permissions |
| **Background jobs** | BullMQ on Redis | Costing roll-ups and report generation are async jobs that shouldn't block the UI now; ready to take on real auction API polling/sync in Phase 2 without a re-architecture |
| **Auction API integration** | MVP: a seed/mock-data generator populating AuctionLot records with representative random data, shaped like the expected API payload. Real integration (scheduled sync service + webhook listener, if supported) deferred to Phase 2 | Proves out the lineage spine and downstream modules now, without waiting on confirmed auction API field mapping |
| **Hosting** | Single cloud VPS or managed platform (Fly.io, Railway, or AWS Lightsail/ECS) to start; scale to full AWS/GCP later | MVP doesn't need Kubernetes-scale infra; keep hosting simple and cheap until usage justifies more |
| **Deployment** | Docker Compose for local/dev parity; CI via GitHub Actions | Keeps environments consistent across the small team and any contracted developers |

**Why not a native desktop app (Electron, etc.):** the "online desktop application" feel — a dense, always-open, keyboard-friendly back-office tool — is achievable in-browser with the stack above, without the extra packaging/update burden of a native shell.

---

*End of MVP scope draft. Intended as a living document — refine sections 3, 6, 7 and 9 against real exporter feedback before committing to build.*
