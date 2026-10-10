/**
 * FastBuyTicket - End-to-End & Integration Test Suite
 * Tests Mock Server, Escrow Lifecycle, All 5 Circuit Adapters and Page Simulation.
 */

const http = require('http');
const { Adapters } = require('../src/adapters.js');

async function runFullSuite() {
  console.log('====================================================');
  console.log('🚀 FastBuyTicket - Inizio Suite di Test Completa');
  console.log('====================================================');

  process.env.PORT = '3008';
  require('../mock-server/server.js');
  await new Promise(r => setTimeout(r, 600));

  function request(path, method = 'GET', data = null) {
    return new Promise((resolve, reject) => {
      const opts = {
        hostname: 'localhost',
        port: 3008,
        path,
        method,
        headers: { 'Content-Type': 'application/json' }
      };
      const req = http.request(opts, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(body) });
          } catch (e) {
            resolve({ status: res.statusCode, text: body });
          }
        });
      });
      req.on('error', reject);
      if (data) req.write(JSON.stringify(data));
      req.end();
    });
  }

  let passedCount = 0;
  let totalCount = 0;

  function assert(title, condition, extra = '') {
    totalCount++;
    if (condition) {
      passedCount++;
      console.log(`✅ [PASS] ${title} ${extra}`);
    } else {
      console.error(`❌ [FAIL] ${title} ${extra}`);
    }
  }

  console.log('\n--- 1. Collaudo Endpoint Mock Server ---');
  const routes = [
    '/mock-event',
    '/ciaotickets/event',
    '/ticketone/event',
    '/ticketmaster/event',
    '/vivaticket/event',
    '/'
  ];

  for (const route of routes) {
    const res = await request(route);
    assert(`Verifica route ${route}`, res.status === 200, `(Status: ${res.status})`);
  }

  console.log('\n--- 2. Collaudo Stripe Escrow Engine (No-Cure No-Pay) ---');
  // Scenario A: Biglietto da 35€ (Tier 1: 6€ flat)
  const preauthA = await request('/api/escrow/preauth', 'POST', { ticketPrice: 35.00, userEmail: 'user@test.it' });
  assert('Preauth Tier 1 (<= 50€)', preauthA.status === 200 && preauthA.body.conciergeFee === 6 && preauthA.body.totalHold === 41);

  // Scenario B: Biglietto da 90€ (Tier 2: 12€ flat)
  const preauthB = await request('/api/escrow/preauth', 'POST', { ticketPrice: 90.00 });
  assert('Preauth Tier 2 (51€-120€)', preauthB.status === 200 && preauthB.body.conciergeFee === 12 && preauthB.body.totalHold === 102);

  // Scenario C: Biglietto da 400€ (Tier 3: 10% cap a 25€)
  const preauthC = await request('/api/escrow/preauth', 'POST', { ticketPrice: 400.00 });
  assert('Preauth Tier 3 (> 120€, cap 25€)', preauthC.status === 200 && preauthC.body.conciergeFee === 25 && preauthC.body.totalHold === 425);

  // Scenario D: Cattura post-acquisto confermato
  const captureRes = await request('/api/escrow/capture', 'POST', { intentId: preauthB.body.intentId, orderId: 'ORD-SUCCESS-1' });
  assert('Capture post-acquisto riuscito', captureRes.status === 200 && captureRes.body.status === 'succeeded' && captureRes.body.chargedAmount === 102);

  // Scenario E: Cancellazione istantanea sold-out a 0.00€
  const cancelRes = await request('/api/escrow/cancel', 'POST', { intentId: preauthA.body.intentId, reason: 'sold_out' });
  assert('Release immediato sold-out (0€ addebito)', cancelRes.status === 200 && cancelRes.body.status === 'canceled' && cancelRes.body.chargedAmount === 0 && cancelRes.body.refundedAmount === 41);

  console.log('\n--- 3. Collaudo Circuit Adapters (5 Circuiti Supportati) ---');
  const circuitTests = [
    { url: 'http://localhost:3008/mock-event', expected: 'mock' },
    { url: 'http://127.0.0.1:3008/mock-event', expected: 'mock' },
    { url: 'https://www.ciaotickets.com/biglietti/evento-rock', expected: 'ciaotickets' },
    { url: 'https://shop.ciaotickets.com/checkout', expected: 'ciaotickets' },
    { url: 'https://www.ticketone.it/event/concerto-san-siro', expected: 'ticketone' },
    { url: 'https://www.ticketmaster.it/event/tour-2026', expected: 'ticketmaster' },
    { url: 'https://www.ticketmaster.com/event/usa-tour', expected: 'ticketmaster' },
    { url: 'https://www.vivaticket.com/it/Ticket/teatro-opera/998', expected: 'vivaticket' },
    { url: 'https://shop.vivaticket.it/it/event/123', expected: 'vivaticket' }
  ];

  for (const ct of circuitTests) {
    const hostname = new URL(ct.url).hostname;
    let matched = null;
    for (const key of Object.keys(Adapters)) {
      if (Adapters[key].matches(hostname)) {
        matched = key;
        break;
      }
    }
    assert(`Match circuit adapter: ${ct.url} -> ${matched}`, matched === ct.expected);
  }

  console.log('\n--- 4. Verifica Metodi Core degli Adapters ---');
  const requiredMethods = ['matches', 'isQueuePage', 'isSoldOut', 'findBuyButtons', 'fillQuantity', 'isCartReserved', 'findFinalSubmitButton', 'isOrderCompleted'];
  for (const [name, adapter] of Object.entries(Adapters)) {
    for (const m of requiredMethods) {
      assert(`Adapter [${name}] implementa [${m}]`, typeof adapter[m] === 'function');
    }
  }

  console.log('\n====================================================');
  console.log(`📊 Risultati: ${passedCount}/${totalCount} test superati con successo!`);
  console.log('====================================================');

  if (passedCount !== totalCount) {
    process.exit(1);
  }
  process.exit(0);
}

runFullSuite().catch(err => {
  console.error('Errore fatale nella suite:', err);
  process.exit(1);
});
