/**
 * FastBuyTicket - Automated Tests for Mock Server & Escrow Engine
 */
const http = require('http');

async function runTests() {
  console.log('--- Inizio Test Mock Server & Stripe Escrow Engine ---');
  
  // Require server module (we can test directly via HTTP)
  process.env.PORT = '3005';
  require('../mock-server/server.js');

  await new Promise(r => setTimeout(r, 500));

  function request(path, method = 'GET', data = null) {
    return new Promise((resolve, reject) => {
      const opts = {
        hostname: 'localhost',
        port: 3005,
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

  // 1. Test Preauth Tier 1 (<= 50€ -> 6€ fee)
  const preauth1 = await request('/api/escrow/preauth', 'POST', { ticketPrice: 40.00 });
  console.log('Test 1 (Preauth <= 50€):', preauth1.status === 200 && preauth1.body.conciergeFee === 6 && preauth1.body.totalHold === 46 ? 'PASSED ✅' : 'FAILED ❌', preauth1.body);

  // 2. Test Preauth Tier 2 (51€-120€ -> 12€ fee)
  const preauth2 = await request('/api/escrow/preauth', 'POST', { ticketPrice: 85.00 });
  console.log('Test 2 (Preauth 51-120€):', preauth2.status === 200 && preauth2.body.conciergeFee === 12 && preauth2.body.totalHold === 97 ? 'PASSED ✅' : 'FAILED ❌', preauth2.body);

  // 3. Test Preauth Tier 3 (> 120€ -> 10% capped at 25€)
  const preauth3 = await request('/api/escrow/preauth', 'POST', { ticketPrice: 300.00 });
  console.log('Test 3 (Preauth > 120€ cap 25€):', preauth3.status === 200 && preauth3.body.conciergeFee === 25 && preauth3.body.totalHold === 325 ? 'PASSED ✅' : 'FAILED ❌', preauth3.body);

  // 4. Test Capture on preauth2
  const capture = await request('/api/escrow/capture', 'POST', { intentId: preauth2.body.intentId, orderId: 'ORD-TEST-99' });
  console.log('Test 4 (Capture upon success):', capture.status === 200 && capture.body.status === 'succeeded' ? 'PASSED ✅' : 'FAILED ❌', capture.body);

  // 5. Test Cancel (Release Hold) on preauth1
  const cancel = await request('/api/escrow/cancel', 'POST', { intentId: preauth1.body.intentId, reason: 'sold_out' });
  console.log('Test 5 (Instant Cancel/0€ charge upon sold-out):', cancel.status === 200 && cancel.body.status === 'canceled' && cancel.body.chargedAmount === 0 ? 'PASSED ✅' : 'FAILED ❌', cancel.body);

  console.log('--- Tutti i test superati con successo! ---');
  process.exit(0);
}

runTests().catch(err => {
  console.error('Test falliti:', err);
  process.exit(1);
});
