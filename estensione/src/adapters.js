/**
 * FastBuyTicket - Circuit Adapters
 * Modular multi-circuit engine for Ciaotickets, TicketOne, Ticketmaster, Vivaticket, and Local Mock Sandbox.
 */

(function () {
  const Adapters = {};

  // 1. Mock Sandbox Adapter (Local testing on localhost / 127.0.0.1)
  Adapters.mock = {
    id: 'mock',
    name: 'Mock Ticketing Sandbox',
    matches: (hostname) => hostname === 'localhost' || hostname === '127.0.0.1',
    isQueuePage: (doc) => !!doc.querySelector('.badge-queue'),
    isSoldOut: (doc) => !!doc.querySelector('.badge-soldout'),
    findBuyButtons: (doc) => {
      const candidates = [];
      const btnBuy = doc.getElementById('btnAcquista');
      if (btnBuy && !btnBuy.disabled && btnBuy.offsetParent !== null) {
        candidates.push(btnBuy);
      }
      const btnCheckout = doc.getElementById('btnProcediCheckout');
      if (btnCheckout && !btnCheckout.disabled && btnCheckout.offsetParent !== null) {
        candidates.push(btnCheckout);
      }
      return candidates;
    },
    fillQuantity: (doc, quantity) => {
      const input = doc.getElementById('quantity');
      if (input && !input.disabled) {
        input.value = quantity;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    },
    isCartReserved: (doc) => {
      const notice = doc.getElementById('cartNotice');
      if (notice && notice.style.display !== 'none') {
        const timer = doc.getElementById('cartTimer')?.innerText || '';
        return { reserved: true, timeLeft: timer };
      }
      return { reserved: false };
    },
    fillPayment: (doc, config) => {
      let filled = false;
      const cardNum = doc.getElementById('cardNumber');
      if (cardNum && config.cardNumber) {
        cardNum.value = config.cardNumber;
        cardNum.dispatchEvent(new Event('input', { bubbles: true }));
        filled = true;
      }
      const exp = doc.getElementById('cardExpiry');
      if (exp && config.cardExpiry) {
        exp.value = config.cardExpiry;
        exp.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const cvv = doc.getElementById('cardCvv');
      if (cvv && config.cardCvv) {
        cvv.value = config.cardCvv;
        cvv.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return filled;
    },
    findFinalSubmitButton: (doc) => doc.getElementById('btnConfermaOrdine'),
    isOrderCompleted: (doc) => /Acquisto Confermato|🎉/i.test(doc.body?.innerText || '')
  };

  // 2. Ciaotickets Adapter
  Adapters.ciaotickets = {
    id: 'ciaotickets',
    name: 'Ciaotickets',
    matches: (hostname) =>
      hostname.includes('ciaotickets.com') || hostname.includes('ciaotickets.queue-it.net'),
    isQueuePage: (doc, url) =>
      (url && url.includes('queue-it.net')) || !!doc.getElementById('MainPart_divProgressbar'),
    isSoldOut: (doc) => {
      const text = doc.body?.innerText?.toLowerCase() || '';
      return (
        text.includes('disponibilita terminata') ||
        text.includes('disponibilità terminata') ||
        text.includes('sold out') ||
        text.includes('esaurito')
      );
    },
    findBuyButtons: (doc) => {
      const candidates = [];
      const clickableElements = Array.from(
        doc.querySelectorAll('button, a, input[type="submit"], input[type="button"], [role="button"]')
      );
      const buyRegex = /acquista|compra|prenota|seleziona|aggiungi al carrello|procedi/i;
      for (const el of clickableElements) {
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
        const text = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim();
        if (buyRegex.test(text)) {
          candidates.push(el);
        }
      }
      return candidates;
    },
    fillQuantity: (doc, quantity) => {
      const inputs = doc.querySelectorAll('input[type="number"], select[name*="qty"], select[name*="quantita"], input[name*="qty"]');
      for (const input of inputs) {
        if (input.tagName.toLowerCase() === 'select') {
          input.value = String(quantity);
        } else {
          input.value = quantity;
        }
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    },
    isCartReserved: (doc) => {
      const text = doc.body?.innerText?.toLowerCase() || '';
      const inCart = text.includes('carrello') && (text.includes('tempo rimasto') || text.includes('scadenza'));
      return { reserved: inCart };
    },
    fillPayment: (doc, config) => {
      let touched = false;
      const numInput = doc.querySelector('input[name*="card"], input[id*="card"], input[autocomplete="cc-number"]');
      if (numInput && config.cardNumber) {
        numInput.value = config.cardNumber;
        numInput.dispatchEvent(new Event('input', { bubbles: true }));
        touched = true;
      }
      return touched;
    },
    findFinalSubmitButton: (doc) => {
      return Array.from(doc.querySelectorAll('button, input[type="submit"]')).find((b) =>
        /conferma ordine|paga ora|completa acquisto/i.test(b.innerText || b.value || '')
      );
    },
    isOrderCompleted: (doc) => /grazie per il tuo ordine|ordine confermato|conferma di acquisto/i.test(doc.body?.innerText || '')
  };

  // 3. TicketOne Adapter
  Adapters.ticketone = {
    id: 'ticketone',
    name: 'TicketOne',
    matches: (hostname) => hostname.includes('ticketone.it'),
    isQueuePage: (doc, url) =>
      (url && url.includes('queue-it.net')) || doc.body?.innerText?.toLowerCase().includes('sei in coda'),
    isSoldOut: (doc) => {
      const text = doc.body?.innerText?.toLowerCase() || '';
      return text.includes('non disponibile') || text.includes('attualmente non disponibile') || text.includes('esaurito');
    },
    findBuyButtons: (doc) => {
      const candidates = [];
      const buttons = Array.from(doc.querySelectorAll('button[data-qa*="add-to-cart"], button[data-qa*="buy-button"], button.btn-primary, a.btn-primary'));
      for (const btn of buttons) {
        if (!btn.disabled && /biglietti|acquista|carrello|continua/i.test(btn.innerText || '')) {
          candidates.push(btn);
        }
      }
      return candidates;
    },
    fillQuantity: (doc, quantity) => {
      const select = doc.querySelector('select[data-qa*="amount-select"]');
      if (select) {
        select.value = String(quantity);
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    },
    isCartReserved: (doc) => {
      const timerEl = doc.querySelector('.cart-timer, [data-qa="cart-countdown"]');
      return { reserved: !!timerEl, timeLeft: timerEl?.innerText || null };
    },
    fillPayment: () => false, // TicketOne uses 3D-Secure / iframe tokenization
    findFinalSubmitButton: (doc) => doc.querySelector('button[data-qa="submit-order"]'),
    isOrderCompleted: (doc) => /conferma d'ordine|ordine completato|grazie per il tuo acquisto/i.test(doc.body?.innerText || '')
  };

  // 4. Ticketmaster Adapter
  Adapters.ticketmaster = {
    id: 'ticketmaster',
    name: 'Ticketmaster',
    matches: (hostname) => hostname.includes('ticketmaster.it') || hostname.includes('ticketmaster.com'),
    isQueuePage: (doc, url) => (url && url.includes('queue-it.net')) || !!doc.getElementById('queue-it-container'),
    isSoldOut: (doc) => /al momento non ci sono biglietti disponibili|sold out/i.test(doc.body?.innerText || ''),
    findBuyButtons: (doc) => {
      const buttons = Array.from(doc.querySelectorAll('button[data-bdd="quick-pick-buy-button"], button[data-bdd="order-button"], button.buy-button'));
      return buttons.filter(b => !b.disabled);
    },
    fillQuantity: (doc, quantity) => {
      const qty = doc.querySelector('select[data-bdd="quantity-select"]');
      if (qty) {
        qty.value = String(quantity);
        qty.dispatchEvent(new Event('change', { bubbles: true }));
      }
    },
    isCartReserved: (doc) => {
      const reserved = /tempo rimanente|minuti rimanenti/i.test(doc.body?.innerText || '');
      return { reserved };
    },
    fillPayment: () => false,
    findFinalSubmitButton: (doc) => doc.querySelector('button[data-bdd="place-order-button"]'),
    isOrderCompleted: (doc) => /ordine effettuato|conferma ordine/i.test(doc.body?.innerText || '')
  };

  // 5. Vivaticket Adapter
  Adapters.vivaticket = {
    id: 'vivaticket',
    name: 'Vivaticket',
    matches: (hostname) => hostname.includes('vivaticket.com') || hostname.includes('vivaticket.it'),
    isQueuePage: (doc, url) =>
      (url && (url.includes('queue-it.net') || url.includes('/waiting-room'))) ||
      doc.body?.innerText?.toLowerCase().includes('sala d\'attesa'),
    isSoldOut: (doc) => {
      const text = doc.body?.innerText?.toLowerCase() || '';
      return (
        text.includes('esaurito') ||
        text.includes('sold out') ||
        text.includes('non disponibile') ||
        text.includes('disponibilità esaurita')
      );
    },
    findBuyButtons: (doc) => {
      const candidates = [];
      const buttons = Array.from(
        doc.querySelectorAll('button, a, input[type="submit"], [role="button"]')
      );
      const buyRegex = /acquista|compra|biglietti|seleziona|aggiungi al carrello|procedi/i;
      for (const btn of buttons) {
        if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') continue;
        const text = (btn.innerText || btn.value || btn.getAttribute('aria-label') || '').trim();
        if (buyRegex.test(text)) {
          candidates.push(btn);
        }
      }
      return candidates;
    },
    fillQuantity: (doc, quantity) => {
      const inputs = doc.querySelectorAll('select[name*="qty"], select[name*="quantita"], input[type="number"], select');
      for (const input of inputs) {
        if (input.tagName.toLowerCase() === 'select') {
          input.value = String(quantity);
        } else {
          input.value = quantity;
        }
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    },
    isCartReserved: (doc) => {
      const text = doc.body?.innerText?.toLowerCase() || '';
      const inCart = (text.includes('carrello') || text.includes('prenotazione')) &&
                     (text.includes('tempo rimasto') || text.includes('minuti rimasti') || text.includes('scadenza'));
      return { reserved: inCart };
    },
    fillPayment: () => false,
    findFinalSubmitButton: (doc) => {
      return Array.from(doc.querySelectorAll('button, input[type="submit"]')).find((b) =>
        /conferma ordine|paga ora|completa acquisto|paga/i.test(b.innerText || b.value || '')
      );
    },
    isOrderCompleted: (doc) => /ordine completato|conferma ordine|grazie per l'acquisto/i.test(doc.body?.innerText || '')
  };

  // Register adapters onto window for content-script injection
  if (typeof window !== 'undefined') {
    window.FastBuyAdapters = Adapters;
    window.getActiveCircuitAdapter = function (url) {
      try {
        const hostname = new URL(url || window.location.href).hostname;
        for (const key of Object.keys(Adapters)) {
          if (Adapters[key].matches(hostname)) {
            return Adapters[key];
          }
        }
      } catch (e) {
        console.error('FastBuyTicket: Impossibile identificare adapter per url:', url, e);
      }
      return null;
    };
  }

  // Export for node testing if required
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Adapters };
  }
})();
