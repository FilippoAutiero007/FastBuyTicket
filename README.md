# FastBuyTicket Monorepo

Personal Checkout Assistant multi-circuito per l'acquisto prioritario di biglietti ad alta richiesta (concerti, eventi, partite) con architettura modulare e garanzia **No-Cure, No-Pay** basata su Stripe Escrow (Auth & Capture).

---

## 📁 Struttura della Repository

La repository è organizzata come monorepo in due macro-moduli:

```
FastBuyTicket/
├── estensione/               # Browser Extension (Manifest V3, popup, core bot & sandbox)
│   ├── manifest.json
│   ├── src/                 # Content script, popup UI, service worker e adapter
│   ├── mock-server/         # Server Node.js di simulazione ticketing e mock Stripe
│   ├── test/                # Test suite integrata (60 test unit/e2e)
│   └── package.json
├── web/                      # Piattaforma Web (Next.js 16 App Router, Tailwind CSS)
│   ├── app/                 # Pagine, layout, API routes (checkout, tickets, webhooks)
│   ├── lib/                 # Logica di business e integrazioni
│   ├── public/              # Asset statici e zip estensione scaricabile
│   └── package.json
├── REPORT_STRATEGICO_MERCATO.md
├── README.md
└── .gitignore
```

---

## 🚀 Moduli

### 1. `estensione/` - Browser Extension & Test Sandbox
- **Engine multi-circuito**: Supporto per Ciaotickets, TicketOne, Ticketmaster, Vivaticket e Sandbox locale.
- **Mock Sandbox & Escrow**: Server locale per simulazione code (Queue-it), sold-out e pre-autorizzazione Stripe.
- **Installazione per sviluppo**:
  1. Apri `chrome://extensions` in Chrome/Brave/Edge.
  2. Attiva la **Modalità sviluppatore**.
  3. Clicca su **Carica estensione non pacchettizzata** e seleziona la cartella `estensione/`.
- **Esecuzione Test**:
  ```bash
  cd estensione
  npm test
  ```

### 2. `web/` - Piattaforma Web FastBuyTicket
- **Stack**: Next.js (App Router), TypeScript, Tailwind CSS.
- **Avvio in locale**:
  ```bash
  cd web
  npm install
  npm run dev
  ```
- **Build di produzione**:
  ```bash
  cd web
  npm run build
  ```
