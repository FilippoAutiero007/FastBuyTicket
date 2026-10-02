# FastBuyTicket (v2.3.0)

Personal Checkout Assistant multi-circuito per l'acquisto prioritario di biglietti ad alta richiesta (concerti, eventi, partite) con architettura modulare e garanzia **No-Cure, No-Pay** basata su Stripe Escrow (Auth & Capture).

---

## 🚀 Nuove Caratteristiche (v2.3.0)

1. **Sandbox Mock Locale (Test a Costo Zero)**:
   - Server Node.js integrato che simula flussi realistici di ticketing (disponibile, sold-out, coda virtuale Queue-it, carrello temporizzato a 10 minuti, checkout).
   - Mock Stripe Auth & Capture: congelamento plafond prima dell'avvio e rilascio istantaneo (0€ addebitati) in caso di sold-out o timeout.
2. **Architettura Modulare Multi-Circuito**:
   - Engine ad adapter (`src/adapters.js`) per supportare:
     - **Ciaotickets** (`ciaotickets.com`, `shop.ciaotickets.com`)
     - **TicketOne** (`ticketone.it`)
     - **Ticketmaster** (`ticketmaster.it`, `ticketmaster.com`)
     - **Vivaticket** (`vivaticket.com`)
     - **Mock Ticketing Sandbox** (`localhost`, `127.0.0.1`)
3. **Escrow & Success-Fee Engine (Stripe Pre-Auth)**:
   - Modello *No-Cure, No-Pay* a scaglioni concierge:
     - Fino a 50€: **6€ flat**
     - Da 51€ a 120€: **12€ flat**
     - Oltre 120€: **10% con cap a 25€**
   - Se l'acquisto fallisce: sblocco immediato del 100% del plafond senza alcuna trattenuta.

---

## 🛠️ Come avviare la Sandbox e testare senza spendere

### 1. Avviare il Mock Server Locale
Nella cartella del progetto:
```bash
npm start
```
Il server si avvierà su `http://localhost:3000`.

Visita `http://localhost:3000` nel browser per accedere all'**Hub di collaudo**, con scenari pre-configurati:
- `http://localhost:3000/ciaotickets/event?price=45.00`
- `http://localhost:3000/ticketone/event?price=85.00`
- `http://localhost:3000/ticketmaster/event?queue=1&price=130.00` (Coda Queue-it)
- `http://localhost:3000/vivaticket/event?soldout=1` (Sold-out immediato con sblocco fondi)

### 2. Eseguire i Test Automatici
```bash
npm test
```
Verifica l'intero ciclo di vita dell'Escrow (preauth per scaglioni, capture e cancel a zero euro) e il riconoscimento automatico degli adapter di circuito.

---

## 📦 Installazione Estensione in Chrome

1. Apri `chrome://extensions`.
2. Attiva la spunta **Modalità sviluppatore**.
3. Clicca **Carica estensione non pacchettizzata** (Load unpacked).
4. Seleziona la cartella `FastBuyTicket`.
5. Apri l'estensione, incolla il link dell'evento (es. `http://localhost:3000/ticketone/event?price=85.00`), imposta il prezzo e premi **Avvia**.
