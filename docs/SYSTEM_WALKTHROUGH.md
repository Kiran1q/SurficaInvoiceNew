# Surfica Export Ops — System Walkthrough
### Version 1.0 · For QA Review & Management Approval

---

## 1. What Is This System?

Surfica Export Ops is an internal operations platform for **M/S Surfica India Ltd** to manage its B2B export business end-to-end — from the moment a customer makes an enquiry, through production and shipping, to the final commercial invoice.

It replaces manual spreadsheets and disconnected document workflows with a single traceable system. Every document in the export lifecycle is created, tracked, and PDF-generated here.

**Who uses it:** Surfica's export operations team (admins). Single-tenant, login-gated.

**What it is not:** It is not a customer-facing portal. It is not an ERP or accounting system. It does not handle payments, GST filings, or inventory.

---

## 2. Full Export Workflow — The Journey

Below is the intended end-to-end journey for a typical export order:

```
Customer → Enquiry → Proforma Invoice (PI) → Work Order → Dispatch → Commercial Invoice
                                ↓
                        [Optional: Advance License tracking]
```

### Step-by-step

| Step | Who Does It | What Happens |
|---|---|---|
| 1. Add Customer | Admin | Customer master created with trade terms (currency, incoterms, payment terms, ports) |
| 2. Set Rate Sheet | Admin | Per-product pricing set for this customer. Used to auto-fill PI prices |
| 3. Create Enquiry | Admin | Customer's product inquiry logged with quantities |
| 4. Create Proforma Invoice | Admin | Formal quotation sent to customer. Can optionally link to an Enquiry for traceability |
| 5. Send PI to Customer | Admin | Status → SENT. Document locked to prevent edits |
| 6. Customer Confirms | Admin | Work Order raised. PI status → APPROVED |
| 7. Production | Admin | Work Order tracked through PENDING → IN_PRODUCTION → READY |
| 8. Create Dispatch | Admin | Physical shipment recorded with container/seal details |
| 9. Create Commercial Invoice | Admin | Final invoice generated against the Dispatch. Auto-locked on creation |
| 10. Advance License | Admin | Optional: track import licence utilization across invoices |

---

## 3. Modules

### 3.1 Customers
Master record for every buyer. Stores contact info, trade preferences (currency, incoterm, payment terms, ports), and links to all their documents.

**Customer Status:**
| Status | Meaning | Behaviour |
|---|---|---|
| `ACTIVE` | Normal operational customer | Appears in all dropdowns for creating PIs, invoices, etc. |
| `INACTIVE` | Archived/no longer active | Currently no edit restriction enforced in UI (future: hide from dropdowns) |

**Rate Sheet (Customer Pricing):**
- One price per product per customer. Latest price always wins (upsert model).
- History of price changes is tracked and shown in the Activity Timeline.
- Rates auto-populate into new PIs when that customer + product is selected.

---

### 3.2 Products
Internal product catalogue (HPL sheets by code, design, finish, thickness).

**Product Status:**
| Status | Meaning |
|---|---|
| `ACTIVE` | Available for use in all documents |
| `INACTIVE` | Can be imported via Excel but currently no UI restriction (future: hide from dropdowns) |

---

### 3.3 Enquiries
A logged customer inquiry — what products they're asking about and in what quantity. Optional starting point before a Proforma Invoice.

**Enquiry Statuses:**
| Status | Meaning | Set By |
|---|---|---|
| `DRAFT` | Just logged, internal only | Auto on creation |
| `ACTIVE` | Acknowledged, being worked on | Manual |
| `NEGOTIATION` | Prices/terms being negotiated | Manual |
| `CONVERTED` | A PI was raised from this enquiry | **Auto** — when a PI links to this enquiry |
| `LOST` | Customer did not proceed | Manual |
| `CANCELLED` | Enquiry was withdrawn | Manual |

**PM Note — Friction Point:**
> `DRAFT` → `ACTIVE` is an unnecessary step. An enquiry that has been logged is already active by definition. Recommend removing `DRAFT` and defaulting to `ACTIVE` on creation. This removes one manual status change with no business value.
>
> `LOST` and `CANCELLED` are effectively the same outcome from an ops perspective. Consider merging into a single terminal status (`CLOSED`) unless there's a specific reporting reason to distinguish them.
>
> **Proposed simplified statuses:** `OPEN` · `NEGOTIATION` · `CONVERTED` · `CLOSED`

**What a linked Enquiry enables:**
- The Enquiry's items can be loaded into a new PI with one click ("↓ Load items")
- The Enquiry timeline shows the PI that was raised against it
- Conversion rate tracking (how many enquiries become orders)

---

### 3.4 Proforma Invoice (PI)
The core commercial document. Sent to the customer before the order is confirmed. Also called a Quotation in the schema.

**PI Statuses:**
| Status | Meaning | Set By | Editable? |
|---|---|---|---|
| `DRAFT` | Being prepared, not yet shared | Auto on creation | ✅ Yes |
| `SENT` | Shared with customer, awaiting confirmation | Manual (admin clicks "Mark as Sent") | ❌ No — locked |
| `APPROVED` | Customer confirmed, Work Order raised | **Auto** — when Work Order is created | ❌ No — locked |
| `REVISED` | A newer version of this PI exists | **Auto** — when "Revise" is triggered | ❌ No — locked (archived) |
| `CANCELLED` | PI void, no order proceeding | Manual | ❌ No — locked |

**The `isImmutable` flag:**
This is an internal database flag (not shown as a status to users). It is set to `true` whenever a PI becomes non-editable (SENT, APPROVED, REVISED, CANCELLED). The API rejects any PATCH request if `isImmutable = true`.

**PM Note — "LOCK" / "SENT" confusion:**
> "SENT" currently does two things at once: it marks the document as shared AND it locks editing. This is correct behaviour — once shared with a customer, the document must not change silently. No action needed here; the design is sound.
>
> However, the user experience of "locking" should be made more explicit in the UI — a visible "🔒 Locked" indicator on SENT/APPROVED PIs so admins understand why the edit button is gone.

**Revise Flow:**
When a PI needs changes after being SENT:
1. Admin clicks **"Revise"**
2. System marks the current PI as `REVISED` + `isImmutable = true` (permanently archived)
3. A new PI is created as a copy (version +1) in `DRAFT` status — fully editable
4. The two PIs are linked via `parentId`

This preserves audit history. The customer sees a new PI number; the old one is traceable.

---

### 3.5 Work Orders
Internal production instruction raised once a customer confirms a PI.

**Work Order Statuses:**
| Status | Meaning | Set By |
|---|---|---|
| `PENDING` | Raised, not yet in production | Auto on creation |
| `IN_PRODUCTION` | Manufacturing underway | Manual |
| `READY` | Goods ready for dispatch | Manual |
| `COMPLETED` | Goods dispatched / order fulfilled | Manual |

**Trigger effect:** Creating a Work Order automatically sets the linked PI status to `APPROVED`. This is the system's confirmation signal — "this PI has been accepted and production has begun."

**PM Note:**
> Work Order status changes are purely manual with no downstream automations. This is intentional for now — the system records progress but does not block or unlock other actions based on WO status. A future improvement would be to only allow Dispatch creation when WO is `READY` or `COMPLETED`.

---

### 3.6 Dispatches
Records the physical shipment event — container number, seal number, packages, weights.

**Dispatch Status:**
| Status | Meaning | Set By |
|---|---|---|
| `DISPATCHED` | Goods shipped | Auto on creation |
| `PENDING` | (Legacy/unused — appears in filter but never assigned) | — |

**PM Note — Friction Point:**
> `PENDING` status on Dispatch is a dead state. Dispatches are only created once goods leave — so they are always `DISPATCHED` immediately. The status field and filter for "PENDING" dispatches should be removed or the status field itself removed entirely, since there is only ever one possible value.
>
> **Recommendation:** Remove the status field from Dispatch. If pre-dispatch planning is needed in future, add it then.

---

### 3.7 Commercial Invoice
The formal export invoice raised after dispatch. Goes out with the shipping documents.

**Commercial Invoice has no status field.** It is locked (`isImmutable = true`) immediately on creation.

**PM Note:**
> This is correct — a Commercial Invoice is a legal financial document and should never be edited after creation. If an error is found, the correct action is to raise a credit note or new invoice (not edit the existing one). No changes needed here.

---

### 3.8 Advance Licenses
Tracks import/export authorisation licences (Advance Authorisation under DGFT). Links licence entitlements to specific products and consumes utilization as Commercial Invoices are raised.

**Advance License Status (computed, not stored):**
| Status | Meaning |
|---|---|
| `ACTIVE` | Licence is valid and has remaining quantity |
| `EXPIRING` | Expiry date is within 30 days |
| `EXPIRED` | Past expiry date |
| `EXHAUSTED` | Entitlement fully utilised |

These statuses are calculated at runtime — they are not stored in the database, which means they are always accurate.

---

## 4. Document Number Sequences

All document numbers are auto-generated and sequential within the financial year:

| Document | Format | Example |
|---|---|---|
| Enquiry | `ENQ/YY-YY+1/NNN` | ENQ/26-27/001 |
| Proforma Invoice | `PI/YY-YY+1/NNN` | PI/26-27/001 |
| Work Order | `WO/YY-YY+1/NNN` | WO/26-27/001 |
| Dispatch Note | `DN/YY-YY+1/NNN` | DN/26-27/001 |
| Commercial Invoice | `INV/YY-YY+1/NNN` | INV/26-27/001 |

Numbers are allocated from the `DocumentSequence` table, which tracks the last-used sequence per prefix per year. They are permanent once assigned — there is no auto-increment gap risk.

---

## 5. PDF Generation

All three export documents are generated server-side as PDFs using **jsPDF + jsPDF-AutoTable**:

| Document | Route | Includes |
|---|---|---|
| Proforma Invoice | `GET /api/pdf/proforma/[id]` | Items table, terms, bank details |
| Commercial Invoice | `GET /api/pdf/invoice/[id]` | Full export invoice, cost bifurcation, declarations |
| Dispatch Note | `GET /api/pdf/dispatch/[id]` | Shipment details, item weights |

PDFs are generated on-demand (not stored). Every download is a fresh render from current database data.

---

## 6. Status Overview — Master Table

| Module | Status | Terminal? | Auto or Manual | Blocks Edits? |
|---|---|---|---|---|
| Customer | `ACTIVE` | No | Manual | No |
| Customer | `INACTIVE` | No | Manual | No |
| Product | `ACTIVE` | No | Manual | No |
| Product | `INACTIVE` | No | Manual | No |
| Enquiry | `DRAFT` | No | Auto | No |
| Enquiry | `ACTIVE` | No | Manual | No |
| Enquiry | `NEGOTIATION` | No | Manual | No |
| Enquiry | `CONVERTED` | Yes* | **Auto** | No |
| Enquiry | `LOST` | Yes | Manual | No |
| Enquiry | `CANCELLED` | Yes | Manual | No |
| PI | `DRAFT` | No | Auto | No — editable |
| PI | `SENT` | No | Manual | **Yes — locked** |
| PI | `APPROVED` | No | **Auto** | **Yes — locked** |
| PI | `REVISED` | Yes | **Auto** | **Yes — locked** |
| PI | `CANCELLED` | Yes | Manual | **Yes — locked** |
| Work Order | `PENDING` | No | Auto | No |
| Work Order | `IN_PRODUCTION` | No | Manual | No |
| Work Order | `READY` | No | Manual | No |
| Work Order | `COMPLETED` | Yes | Manual | No |
| Dispatch | `DISPATCHED` | Yes | Auto | No |
| Adv. License | `ACTIVE` | No | Computed | No |
| Adv. License | `EXPIRING` | No | Computed | No |
| Adv. License | `EXPIRED` | Yes | Computed | No |
| Adv. License | `EXHAUSTED` | Yes | Computed | No |

*CONVERTED enquiries can technically be re-opened manually but have no business reason to be.

---

## 7. State Transition Diagram

```
ENQUIRY
  DRAFT ──(manual)──▶ ACTIVE ──(manual)──▶ NEGOTIATION
                          │                      │
                          └──────────────────────┤
                                                 ▼
                                         CONVERTED (auto, when PI linked)
                                         LOST (manual)
                                         CANCELLED (manual)

PROFORMA INVOICE (PI)
  DRAFT ──(Mark Sent)──▶ SENT ──(Work Order created)──▶ APPROVED
    ▲                      │
    │ (Revise creates       └──(Revise)──▶ REVISED (archived)
    │  new DRAFT copy)
    │
  [new PI DRAFT] ◀─────────┘
  DRAFT / SENT / APPROVED ──(manual)──▶ CANCELLED

WORK ORDER
  PENDING ──▶ IN_PRODUCTION ──▶ READY ──▶ COMPLETED

DISPATCH
  [created] ──▶ DISPATCHED (immediate, no progression)

COMMERCIAL INVOICE
  [created] ──▶ LOCKED (isImmutable, no status, no edits ever)
```

---

## 8. PM Review — Friction Analysis & Recommendations

### Issues Found

| # | Issue | Module | Impact | Recommendation |
|---|---|---|---|---|
| 1 | `DRAFT` enquiry status is meaningless | Enquiry | Low friction | Remove `DRAFT`; default to `ACTIVE` on creation |
| 2 | `LOST` and `CANCELLED` are indistinct | Enquiry | Confusion | Merge into `CLOSED` with an optional reason note |
| 3 | Dispatch `PENDING` status is a dead state | Dispatch | Confusion | Remove status field from Dispatch; it is always Dispatched |
| 4 | No visible lock indicator on PI | PI | UX friction | Show "🔒 Document Locked" banner when isImmutable=true |
| 5 | Work Order creation requires manual item entry | Work Order | Clicks | Items auto-populate from the linked PI (already implemented) |
| 6 | No gate between WO status and Dispatch creation | Work Order / Dispatch | Process risk | Optionally warn/block Dispatch if WO is not READY |
| 7 | INACTIVE customer/product has no UI effect | Customer, Product | Confusion | Hide INACTIVE records from creation dropdowns |

### What Is Working Well
- **PI Revise flow** — clean audit trail, no data loss, version history preserved
- **isImmutable lock** — prevents accidental edits to shared documents
- **Rate sheet auto-population** — reduces manual price entry on every PI
- **Customer trade terms auto-fill** — currency, incoterms, ports auto-populate on PI
- **Enquiry → PI link** — optional but useful; does not restrict PI creation
- **Document numbers** — sequential, year-aware, permanent
- **Activity Timeline** — single view of all events per customer

---

## 9. Recommended Status Simplification (Proposed)

### Enquiry (Current → Proposed)
```
CURRENT:  DRAFT · ACTIVE · NEGOTIATION · CONVERTED · LOST · CANCELLED
PROPOSED: OPEN  · NEGOTIATION · CONVERTED · CLOSED
```
- `OPEN` replaces both DRAFT and ACTIVE (no meaningful difference operationally)
- `CLOSED` replaces both LOST and CANCELLED (with optional dropdown: "Lost / Cancelled / No Response")
- `CONVERTED` stays as auto-set when PI is linked

### Dispatch (Current → Proposed)
```
CURRENT:  PENDING · DISPATCHED
PROPOSED: (remove status field entirely — dispatch = always dispatched)
```

### Everything Else — No Change Needed
PI, Work Order, Advance License statuses are clean and justified.

---

## 10. Module Access Map

| Module | Create | Edit | Delete | PDF |
|---|---|---|---|---|
| Customers | ✅ | ✅ | ✅ (with confirmation if linked docs exist) | — |
| Products | ✅ | ✅ | ✅ | — |
| Rate Sheet | ✅ | ✅ (inline) | ✅ | — |
| Enquiries | ✅ | ✅ | — | — |
| Proforma Invoices | ✅ | ✅ (only DRAFT) | — | ✅ |
| Work Orders | ✅ | Status only | — | — |
| Dispatches | ✅ | ✅ | — | ✅ |
| Commercial Invoices | ✅ | ❌ (locked on creation) | — | ✅ |
| Advance Licenses | ✅ | ✅ | — | — |

---

## 11. Tech Stack (For QA Reference)

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Database | SQLite via Prisma ORM |
| Auth | NextAuth.js (email + password, single user) |
| UI | shadcn/ui + Tailwind CSS |
| PDF Generation | jsPDF + jsPDF-AutoTable (server-side, on-demand) |
| State Management | TanStack Query (React Query) |
| Hosting | Local dev / can be deployed to any Node.js host |

---

## 12. Known Gaps / Out of Scope (V1)

| Gap | Notes |
|---|---|
| No email sending | PIs are downloaded and emailed manually outside the system |
| No payment tracking | Payment receipts / reconciliation not in scope |
| No GST / tax calculation | Export invoices are zero-rated; no GST computation needed |
| No user roles | Single admin user; no role-based access control |
| No customer portal | Buyers cannot log in or view their documents |
| No multi-currency conversion | Amounts stored as entered; no FX rate engine |
| No inventory | Stock levels not tracked; only shipment quantities |

---

*Document prepared for internal QA and management review. Last updated: May 2026.*
