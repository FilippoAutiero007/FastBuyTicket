/**
 * FastBuyTicket - Mock Ticketing & Stripe Escrow Server
 * Zero-dependency Node.js HTTP server for staging and stress-testing.
 */

const http = require('http');

const PORT = process.env.PORT || 3000;

// In-memory Escrow / PaymentIntents storage
const paymentIntents = new Map();

// Helper to calculate tier-based concierge fee (defined by Marketing & Sales)
function calculateConciergeFee(ticketPrice) {
  const price = Number(ticketPrice) || 0;
  if (price <= 50) {
    return 6.0; // Flat 6€
  } else if (price <= 120) {
    return 12.0; // Flat 12€
  } else {
    // 10% with cap of 25€
    const pct = price * 0.1;
    return Math.min(25.0, Math.round(pct * 100) / 100);
  }
}

// Utility to parse JSON request body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(payload));
}

function sendHtml(res, statusCode, html) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(html);
}

// Mock Ticketing Pages HTML Generator
function renderMockTicketPage(circuitName, query) {
  const isSoldOut = query.soldout === '1';
  const isQueue = query.queue === '1';
  const price = parseFloat(query.price || '65.00');
  const eventName = query.event || 'Concerto Coldplay - Music of the Spheres 2026';

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <title>[MOCK ${circuitName.toUpperCase()}] - ${eventName}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    :root {
      --bg: #0f172a;
      --card: #1e293b;
      --accent: #2563eb;
      --accent-hover: #1d4ed8;
      --success: #16a34a;
      --danger: #dc2626;
      --text: #f8fafc;
      --muted: #94a3b8;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 2rem;
      display: flex;
      justify-content: center;
    }
    .container {
      max-width: 650px;
      width: 100%;
      background: var(--card);
      border-radius: 12px;
      padding: 2rem;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5);
    }
    .badge {
      display: inline-block;
      padding: 0.35rem 0.75rem;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      margin-bottom: 1rem;
    }
    .badge-circuit { background: #3b82f6; color: white; }
    .badge-queue { background: #eab308; color: black; }
    .badge-soldout { background: var(--danger); color: white; }
    .badge-available { background: var(--success); color: white; }
    h1 { margin-top: 0; font-size: 1.5rem; }
    .meta { color: var(--muted); margin-bottom: 1.5rem; }
    .price { font-size: 1.75rem; font-weight: 800; color: #38bdf8; margin: 1rem 0; }
    .qty-selector { display: flex; align-items: center; gap: 0.5rem; margin: 1.5rem 0; }
    .qty-selector input {
      width: 60px;
      padding: 0.5rem;
      border-radius: 6px;
      border: 1px solid #475569;
      background: #0f172a;
      color: white;
      text-align: center;
      font-size: 1.1rem;
    }
    button.btn {
      width: 100%;
      padding: 1rem;
      font-size: 1.1rem;
      font-weight: 700;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.2s;
    }
    .btn-buy { background: var(--accent); color: white; }
    .btn-buy:hover { background: var(--accent-hover); }
    .btn-disabled { background: #475569; color: #94a3b8; cursor: not-allowed; }
    #cartNotice {
      display: none;
      background: #064e3b;
      border: 1px solid var(--success);
      padding: 1rem;
      border-radius: 8px;
      margin-top: 1.5rem;
    }
    #checkoutModal {
      display: none;
      margin-top: 1.5rem;
      background: #091224;
      border: 1px solid #334155;
      padding: 1.5rem;
      border-radius: 8px;
    }
    input[type="text"], input[type="email"] {
      width: 100%;
      padding: 0.6rem;
      margin: 0.4rem 0 1rem;
      border-radius: 6px;
      border: 1px solid #475569;
      background: #1e293b;
      color: white;
      box-sizing: border-box;
    }
  </style>
</head>
<body data-circuit="${circuitName}">
  <div class="container">
    <div>
      <span class="badge badge-circuit">${circuitName.toUpperCase()} MOCK SANDBOX</span>
      ${isQueue ? '<span class="badge badge-queue">Coda Virtuale Attiva</span>' : ''}
      ${isSoldOut ? '<span class="badge badge-soldout">Sold Out</span>' : '<span class="badge badge-available">Disponibile</span>'}
    </div>
    <h1 id="event-title">${eventName}</h1>
    <div class="meta">Stadio San Siro, Milano | 12 Luglio 2026 - Ore 21:00</div>
    <div class="price" id="ticket-price">€${price.toFixed(2)} <span style="font-size: 0.9rem; color: var(--muted); font-weight: normal;">cad.</span></div>

    ${isQueue ? `
      <div style="padding: 2rem; background: #1e293b; border-radius: 8px; text-align: center;">
        <h2 style="color: #eab308;">Sei in coda virtuale (Queue-it)</h2>
        <p>Posti stimati prima di te: <strong>142</strong></p>
        <p class="meta">Non ricaricare la pagina per non perdere la priorità.</p>
      </div>
    ` : isSoldOut ? `
      <div style="padding: 2rem; background: #3b1111; border-radius: 8px; text-align: center;">
        <h2 style="color: #ef4444;">Disponibilità terminata</h2>
        <p>I biglietti per questo evento sono al momento esauriti.</p>
        <button class="btn btn-disabled" disabled>Non Disponibile</button>
      </div>
    ` : `
      <div id="buyForm">
        <div class="qty-selector">
          <label for="quantity">Quantità Biglietti:</label>
          <input type="number" id="quantity" name="quantity" min="1" max="6" value="1">
        </div>
        <button id="btnAcquista" class="btn btn-buy" onclick="handleAddToCart()">ACQUISTA ORA</button>
      </div>

      <div id="cartNotice">
        <h3 style="margin-top:0; color: #4ade80;">✓ Biglietti Riservati nel Carrello!</h3>
        <p>Hai bloccato i tuoi posti. Rimangono <strong id="cartTimer">09:59</strong> prima del rilascio.</p>
        <button id="btnProcediCheckout" class="btn btn-buy" style="background:#16a34a;" onclick="openCheckout()">PROCEDI AL PAGAMENTO</button>
      </div>

      <div id="checkoutModal">
        <h3>Checkout Rapido - Dati Acquirente</h3>
        <label>Nome e Cognome:</label>
        <input type="text" id="buyerName" value="Mario Rossi">
        <label>Email Conferma:</label>
        <input type="email" id="buyerEmail" value="mario.rossi@example.com">
        <label>Numero Carta:</label>
        <input type="text" id="cardNumber" placeholder="4242 •••• •••• 4242">
        <div style="display:flex; gap: 1rem;">
          <div style="flex:1;">
            <label>Scadenza:</label>
            <input type="text" id="cardExpiry" placeholder="12/28">
          </div>
          <div style="flex:1;">
            <label>CVV:</label>
            <input type="text" id="cardCvv" placeholder="123">
          </div>
        </div>
        <button id="btnConfermaOrdine" class="btn btn-buy" onclick="completeOrder()">CONFERMA ORDINE (€<span id="totalCheckoutPrice">${price.toFixed(2)}</span>)</button>
      </div>
    `}
  </div>

  <script>
    let timerSeconds = 600;
    let timerInterval = null;

    function handleAddToCart() {
      document.getElementById('buyForm').style.display = 'none';
      document.getElementById('cartNotice').style.display = 'block';
      
      // Dispatch custom event for content-script detection
      window.dispatchEvent(new CustomEvent('fastbuy:cart_locked', {
        detail: {
          circuit: '${circuitName}',
          price: ${price},
          quantity: parseInt(document.getElementById('quantity').value, 10)
        }
      }));

      timerInterval = setInterval(() => {
        timerSeconds--;
        const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
        const secs = String(timerSeconds % 60).padStart(2, '0');
        const el = document.getElementById('cartTimer');
        if (el) el.innerText = mins + ':' + secs;
        if (timerSeconds <= 0) {
          clearInterval(timerInterval);
          alert('Tempo scaduto! I biglietti sono stati rilasciati.');
          location.reload();
        }
      }, 1000);
    }

    function openCheckout() {
      document.getElementById('checkoutModal').style.display = 'block';
    }

    function completeOrder() {
      const qty = parseInt(document.getElementById('quantity').value, 10);
      const total = (${price} * qty).toFixed(2);
      const orderId = 'MOCK-ORD-' + Math.random().toString(36).substring(2, 9).toUpperCase();
      
      // Dispatch order complete event
      window.dispatchEvent(new CustomEvent('fastbuy:order_completed', {
        detail: {
          orderId: orderId,
          total: total,
          circuit: '${circuitName}'
        }
      }));

      document.body.innerHTML = \`
        <div class="container" style="text-align: center; border-color: #16a34a;">
          <h1 style="color: #4ade80;">🎉 Acquisto Confermato!</h1>
          <p>Il tuo ordine <strong>\${orderId}</strong> è andato a buon fine.</p>
          <p class="price">Totale Biglietteria: €\${total}</p>
          <div style="background: #091224; padding: 1rem; border-radius: 8px; margin: 1rem 0;">
            <p style="color: #38bdf8; margin: 0;">Ricevuta inviata a \${document.getElementById('buyerEmail').value}</p>
          </div>
          <button class="btn btn-buy" onclick="window.location.href='/'">Torna alla Sandbox</button>
        </div>
      \`;
    }
  </script>
</body>
</html>`;
}

// Hub page listing test scenarios
function renderHubPage() {
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <title>FastBuyTicket - Sandbox Hub</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 2rem; }
    .card { background: #1e293b; padding: 1.5rem; border-radius: 8px; margin-bottom: 1.5rem; max-width: 800px; }
    a { color: #38bdf8; text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th, td { text-align: left; padding: 0.75rem; border-bottom: 1px solid #334155; }
    .badge { padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; }
    .bg-green { background: #166534; }
    .bg-yellow { background: #854d0e; }
    .bg-red { background: #991b1b; }
    code { background: #020617; padding: 2px 6px; border-radius: 4px; color: #38bdf8; }
  </style>
</head>
<body>
  <h1>⚡ FastBuyTicket - Local Sandbox & Mock Engine</h1>
  <p>Ambiente di collaudo a costo zero per testare l'estensione su diversi circuiti, code virtuali e flusso Stripe Escrow.</p>

  <div class="card">
    <h2>1. Scenari di Biglietteria (Test Circuiti)</h2>
    <table>
      <thead>
        <tr>
          <th>Circuito</th>
          <th>Scenario</th>
          <th>Prezzo</th>
          <th>Link Test</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Localhost Sandbox</strong></td>
          <td><span class=\"badge bg-green\">Disponibile</span> Default Mock</td>
          <td>€65.00</td>
          <td><a href=\"/mock-event\">/mock-event</a></td>
        </tr>
        <tr>
          <td><strong>Ciaotickets</strong></td>
          <td><span class="badge bg-green">Disponibile</span> Normale</td>
          <td>€45.00</td>
          <td><a href="/ciaotickets/event?price=45.00">/ciaotickets/event?price=45</a></td>
        </tr>
        <tr>
          <td><strong>TicketOne</strong></td>
          <td><span class="badge bg-green">Disponibile</span> High Demand</td>
          <td>€85.00</td>
          <td><a href="/ticketone/event?price=85.00">/ticketone/event?price=85</a></td>
        </tr>
        <tr>
          <td><strong>Ticketmaster</strong></td>
          <td><span class="badge bg-yellow">In Coda</span> Virtual Queue-it</td>
          <td>€130.00</td>
          <td><a href="/ticketmaster/event?queue=1&price=130.00">/ticketmaster/event?queue=1</a></td>
        </tr>
        <tr>
          <td><strong>Vivaticket</strong></td>
          <td><span class="badge bg-red">Sold Out</span> Esaurito</td>
          <td>€55.00</td>
          <td><a href="/vivaticket/event?soldout=1">/vivaticket/event?soldout=1</a></td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="card">
    <h2>2. API Escrow & Fee Engine (Stripe Auth & Capture Mock)</h2>
    <p>Endpoints disponibili per il Service Worker:</p>
    <ul>
      <li><code>POST /api/escrow/preauth</code> - Blocca importo biglietto + fee concierge (<a href="javascript:testPreauth()">Test via console</a>)</li>
      <li><code>POST /api/escrow/capture</code> - Cattura saldo e fee ad acquisto confermato</li>
      <li><code>POST /api/escrow/cancel</code> - Rilascia istantaneamente il blocco (0€ addebitati)</li>
      <li><code>GET /api/escrow/intents</code> - Visualizza storico transazioni simulate</li>
    </ul>
    <div id="apiOutput" style="background:#020617; padding: 1rem; border-radius: 6px; font-family:monospace; margin-top:1rem; max-height:200px; overflow:auto;">
      Stato escrow corrente: monitor attivo.
    </div>
  </div>

  <script>
    async function testPreauth() {
      const res = await fetch('/api/escrow/preauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketPrice: 85.00, userEmail: 'test@example.com' })
      });
      const data = await res.json();
      document.getElementById('apiOutput').innerText = JSON.stringify(data, null, 2);
    }
  </script>
</body>
</html>`;
}

// Create HTTP server
const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;
  const method = req.method;
  const query = Object.fromEntries(reqUrl.searchParams);

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  // Routing
  try {
    if (pathname === '/' || pathname === '/index.html') {
      return sendHtml(res, 200, renderHubPage());
    }

    // Mock Ticketing Event Endpoints
    if (pathname.startsWith('/mock-event')) {
      return sendHtml(res, 200, renderMockTicketPage('mock', query));
    }
    if (pathname.startsWith('/ciaotickets/event')) {
      return sendHtml(res, 200, renderMockTicketPage('ciaotickets', query));
    }
    if (pathname.startsWith('/ticketone/event')) {
      return sendHtml(res, 200, renderMockTicketPage('ticketone', query));
    }
    if (pathname.startsWith('/ticketmaster/event')) {
      return sendHtml(res, 200, renderMockTicketPage('ticketmaster', query));
    }
    if (pathname.startsWith('/vivaticket/event')) {
      return sendHtml(res, 200, renderMockTicketPage('vivaticket', query));
    }

    // Stripe Auth & Capture Mock Escrow APIs
    if (pathname === '/api/escrow/preauth' && method === 'POST') {
      const body = await parseBody(req);
      const ticketPrice = parseFloat(body.ticketPrice || 0);
      if (ticketPrice <= 0) {
        return sendJson(res, 400, { ok: false, error: 'Prezzo biglietto non valido' });
      }

      const fee = calculateConciergeFee(ticketPrice);
      const totalHold = Math.round((ticketPrice + fee) * 100) / 100;
      const intentId = 'pi_mock_' + Math.random().toString(36).substring(2, 12);

      const intent = {
        id: intentId,
        userEmail: body.userEmail || 'user@example.com',
        ticketPrice,
        conciergeFee: fee,
        totalHold,
        currency: 'EUR',
        status: 'requires_capture', // Stripe equivalent: funds frozen
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      paymentIntents.set(intentId, intent);
      return sendJson(res, 200, {
        ok: true,
        intentId: intent.id,
        status: intent.status,
        ticketPrice: intent.ticketPrice,
        conciergeFee: intent.conciergeFee,
        totalHold: intent.totalHold,
        message: 'Plafond congelato con successo (nessun addebito effettivo)'
      });
    }

    if (pathname === '/api/escrow/capture' && method === 'POST') {
      const body = await parseBody(req);
      const intentId = body.intentId;
      const intent = paymentIntents.get(intentId);

      if (!intent) {
        return sendJson(res, 404, { ok: false, error: 'PaymentIntent non trovato' });
      }

      if (intent.status !== 'requires_capture') {
        return sendJson(res, 400, { ok: false, error: `Impossibile catturare intent con stato: ${intent.status}` });
      }

      intent.status = 'succeeded';
      intent.orderId = body.orderId || ('ORD-' + Math.random().toString(36).substring(2, 8));
      intent.capturedAt = new Date().toISOString();
      intent.updatedAt = new Date().toISOString();

      return sendJson(res, 200, {
        ok: true,
        intentId: intent.id,
        status: intent.status,
        orderId: intent.orderId,
        chargedAmount: intent.totalHold,
        message: 'Biglietto acquistato! Importo e concierge fee addebitati con successo.'
      });
    }

    if (pathname === '/api/escrow/cancel' && method === 'POST') {
      const body = await parseBody(req);
      const intentId = body.intentId;
      const intent = paymentIntents.get(intentId);

      if (!intent) {
        return sendJson(res, 404, { ok: false, error: 'PaymentIntent non trovato' });
      }

      if (intent.status !== 'requires_capture') {
        return sendJson(res, 400, { ok: false, error: `Impossibile cancellare intent con stato: ${intent.status}` });
      }

      intent.status = 'canceled';
      intent.cancelReason = body.reason || 'tickets_sold_out_or_timeout';
      intent.canceledAt = new Date().toISOString();
      intent.updatedAt = new Date().toISOString();

      return sendJson(res, 200, {
        ok: true,
        intentId: intent.id,
        status: intent.status,
        chargedAmount: 0.0,
        refundedAmount: intent.totalHold,
        message: 'Plafond rilasciato istantaneamente al 100%. Addebito effettivo: 0.00€.'
      });
    }

    if (pathname === '/api/escrow/intents' && method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        intents: Array.from(paymentIntents.values()).reverse()
      });
    }

    if (pathname.startsWith('/api/escrow/intent/') && method === 'GET') {
      const intentId = pathname.replace('/api/escrow/intent/', '');
      const intent = paymentIntents.get(intentId);
      if (!intent) {
        return sendJson(res, 404, { ok: false, error: 'PaymentIntent non trovato' });
      }
      return sendJson(res, 200, { ok: true, intent });
    }

    return sendJson(res, 404, { ok: false, error: 'Rotta non trovata' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`[FastBuyTicket Mock Sandbox] Server in esecuzione su http://localhost:${PORT}`);
});
