# Haulwright TMS

An interactive prototype of a transportation management system for freight carriers and dispatchers, covering a load's life from rate confirmation to paid.

**Live demo:** https://jnadif.github.io/haulwright-tms/

It is a front-end prototype only. All data is mock data held in memory, and every change resets when the page reloads.

## Run it

Requires Node.js 18 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

`npm run build` produces a production build in `dist/`, and `npm run preview` serves it.

## What's in it

A role switcher in the top bar moves between two views that share the same state, so an action in one shows up in the other.

### Office Dispatcher & Admin Portal

- **Dispatch & Load Board** — KPI strip (active loads, weekly gross revenue, average rate per mile, pending rate cons) and a load table you can filter by status and search. Clicking a load opens a drawer with the stop timeline, financials, accessorial charges, the document vault, and a "Generate Invoice & Factoring Packet" button.
- **AI Rate Con Ingestion** — opened by `+ AI Upload Rate Con` from anywhere. Upload step, animated parsing step, then a split-screen review: the source document on the left, editable extracted fields with confidence indicators on the right. Confirming with a driver creates a Dispatched load; without one it is saved as Draft - AI Review.
- **Invoicing & Factoring** — unbilled, open, factored and paid totals; a Factoring Batch Builder that previews the merged packet (Invoice + Rate Con + BOL + POD) and submits to RTS Financial or OTR Solutions; and a receivables ledger.
- **Driver Settlements & Debt Ledger** — weekly statement per driver: load earnings (percentage split for owner-operators, per-mile for company drivers), approved reimbursements, recurring deductions, and a cash advance tracker with an auto-deducted installment.
- **Fleet, IFTA & Compliance** — CDL, medical card and annual DOT inspection dates with expired and 30-day warning badges, and a quarter-to-date IFTA estimate by state.

### Driver Mobile View

Rendered inside a phone frame, for one driver at a time.

- **Load** — the active load, a navigation link, and a one-tap status button: Arrived at Pickup → Loaded / In Transit → Arrived at Delivery → Delivered.
- **Scan** — simulated camera capture for POD, BOL, fuel receipts and lumper receipts, attached to the load you choose.
- **My Pay** — the upcoming settlement and cash advance balance.

## What is simulated

- **Rate con parsing.** No file is read or uploaded. Any file you choose is treated as one of three built-in sample rate cons.
- **Document scanning, invoices and factoring packets.** These are on-screen mock-ups; no PDFs are produced and nothing is sent anywhere.
- **Data.** The carrier, drivers and facilities are invented. Broker names are real companies; their MC numbers were checked against FMCSA SAFER records on 2026-12-30. The loads, references and rates attributed to them are fictional.
- **IFTA tax rates.** Approximate diesel rates, for illustration. Do not use them for filing.
- **Dates.** Seed data is generated relative to the current date so the board always looks current.

## Project layout

```
src/
  App.jsx               role switch, view routing, modal and drawer state
  store.jsx             in-memory state and every action that changes it
  index.css             Tailwind import and design tokens
  lib/
    calc.js             statuses, RPM, KPIs, settlement and IFTA math
    format.js           money, number and date formatting
  data/
    seed.js             carrier, brokers, drivers, loads, receipts, IFTA rows
    rateCons.js         sample rate confirmations for the ingestion modal
  components/
    ui.jsx              Badge, Button, Card, Modal, Drawer, Toasts
    TopBar.jsx          role switcher and the upload button
    Sidebar.jsx         office navigation
    LoadDrawer.jsx      load detail drawer
    RateConModal.jsx    AI ingestion flow
  views/
    DispatchBoard.jsx
    Invoicing.jsx
    Settlements.jsx
    Compliance.jsx
    DriverMobile.jsx
```

To change the mock data, edit `src/data/seed.js`. To change how pay, KPIs or fuel tax are calculated, edit `src/lib/calc.js`.

## Stack

React 18, Vite 6, Tailwind CSS 4 and lucide-react icons. The UI components follow shadcn/ui patterns but are hand-written in `src/components/ui.jsx`; shadcn itself is not installed. Fonts (Inter and Plus Jakarta Sans) load from Google Fonts.
