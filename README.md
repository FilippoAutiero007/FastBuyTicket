# FastBuyTicket

> **Status: Discontinued / Archived**
>
> **Why this project was abandoned:**
> - **Legal restrictions:** Reselling event tickets for profit outside authorized primary channels is illegal in Italy (Law 232/2016, secondary ticketing regulations).
> - **Payment & platform constraints:** Automated ticket purchasing conflicts with ticketing platforms' anti-bot protections and Stripe's acceptable-use / refund fee model (non-refundable processing fees on failed/refunded orders).
> - **Purpose of this archive:** Preserved strictly for educational and architectural reference (Next.js App Router, Stripe Auth & Capture, Manifest V3 extension, and local mock sandbox).

---

Multi-circuit Personal Checkout Assistant for high-demand ticket purchases (concerts, events, matches) with a modular architecture and a **No-Cure, No-Pay** model backed by Stripe Escrow (Auth & Capture).

---

## 📁 Repository Structure

The repository is organized as a monorepo with two main modules:

```
FastBuyTicket/
├── estensione/               # Browser Extension (Manifest V3, popup, core bot & sandbox)
│   ├── manifest.json
│   ├── src/                  # Content script, popup UI, service worker, and adapters
│   ├── mock-server/          # Local Node.js ticketing & Stripe mock server
│   ├── test/                 # Integrated test suite (60 unit/e2e tests)
│   └── package.json
├── web/                      # Web Platform (Next.js App Router, Tailwind CSS)
│   ├── app/                  # Pages, layouts, API routes (checkout, tickets, webhooks)
│   ├── lib/                  # Business logic and integrations
│   ├── public/               # Static assets and downloadable extension zip
│   └── package.json
├── REPORT_STRATEGICO_MERCATO.md
├── README.md
└── .gitignore
```

---

## 🚀 Modules

### 1. `estensione/` - Browser Extension & Test Sandbox
- **Multi-circuit engine:** Adapters for Ciaotickets, TicketOne, Ticketmaster, Vivaticket, and a local Sandbox.
- **Mock Sandbox & Escrow:** Local server simulating virtual queues (Queue-it), sold-out states, and Stripe pre-authorization.
- **Development installation:**
  1. Open `chrome://extensions` in Chrome/Brave/Edge.
  2. Enable **Developer mode**.
  3. Click **Load unpacked** and select the `estensione/` folder.
- **Run tests:**
  ```bash
  cd estensione
  npm test
  ```

### 2. `web/` - FastBuyTicket Web Platform
- **Stack:** Next.js (App Router), TypeScript, Tailwind CSS.
- **Run locally:**
  ```bash
  cd web
  npm install
  npm run dev
  ```
- **Production build:**
  ```bash
  cd web
  npm run build
  ```
