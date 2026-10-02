/**
 * Test circuit adapters matching and logic
 */
const { Adapters } = require('../src/adapters.js');

console.log('--- Test Inizializzazione Adapters ---');

const testCases = [
  { url: 'http://localhost:3000/mock-event', expected: 'mock' },
  { url: 'http://127.0.0.1:3000/mock-event', expected: 'mock' },
  { url: 'https://www.ciaotickets.com/biglietti/evento', expected: 'ciaotickets' },
  { url: 'https://shop.ciaotickets.com/order', expected: 'ciaotickets' },
  { url: 'https://www.ticketone.it/event/concerto-12345', expected: 'ticketone' },
  { url: 'https://www.ticketmaster.it/artist/coldplay', expected: 'ticketmaster' },
  { url: 'https://www.vivaticket.com/it/Ticket/concerto/12345', expected: 'vivaticket' },
  { url: 'https://shop.vivaticket.it/it/event', expected: 'vivaticket' }
];

let allPassed = true;
for (const tc of testCases) {
  const hostname = new URL(tc.url).hostname;
  let matched = null;
  for (const key of Object.keys(Adapters)) {
    if (Adapters[key].matches(hostname)) {
      matched = key;
      break;
    }
  }
  const ok = matched === tc.expected;
  console.log(`Matching [${tc.url}] -> ${matched} (Expected: ${tc.expected}): ${ok ? 'PASSED ✅' : 'FAILED ❌'}`);
  if (!ok) allPassed = false;
}

if (!allPassed) {
  console.error('Alcuni test adapter sono falliti.');
  process.exit(1);
}

console.log('Tutti gli adapter verificati con successo! ✅');
process.exit(0);
