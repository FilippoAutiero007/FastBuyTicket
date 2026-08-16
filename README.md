# FastBuyTicket

Estensione Chrome MV3 specifica per Ciaotickets.

FastBuyTicket apre rapidamente un link Ciaotickets, controlla la comparsa di pulsanti come `ACQUISTA`, entra nello shop o nella coda Queue-it quando il link e disponibile, prova a impostare la quantita e continua nei passaggi non sensibili come `AGGIUNGI`, `CONTINUA` o `PROCEDI`. 

Con l'opzione **pagamento automatico**, puo compilare automaticamente i dati della carta di pagamento e procedere con l'acquisto.

## Uso

1. Apri `chrome://extensions`.
2. Attiva `Modalita sviluppatore`.
3. Clicca `Carica estensione non pacchettizzata`.
4. Seleziona questa cartella:
   `C:\Users\pippo\OneDrive\Desktop\FastBuyTicket`
5. Fai login su Ciaotickets prima dell'avvio, se l'evento lo richiede.
6. Apri l'estensione, incolla il link Ciaotickets del biglietto e premi `Avvia`.

## Pagamento Automatico

Per abilitare il pagamento automatico:

1. Nella sezione "Dati Carta (pagamento automatico)", spunta "Abilita pagamento automatico"
2. Inserisci i dati della carta:
   - Numero carta
   - Scadenza (MM/AA)
   - CVV
   - Nome titolare
   - Email (per conferma)
3. Salva la configurazione e avvia l'acquisto

**Nota**: I dati della carta vengono salvati solo localmente nell'estensione e non vengono mai trasmessi a terzi. Il pagamento richiede sempre la conferma finale manuale per sicurezza.

## Link supportati

- `https://www.ciaotickets.com/*`
- `https://shop.ciaotickets.com/*`
- `https://ciaotickets.queue-it.net/*`

## Messaggio esterno opzionale

Un watcher esterno puo avviare l'estensione con:

```js
chrome.runtime.sendMessage({
  type: "availability_signal",
  config: {
    ticketUrl: "https://www.ciaotickets.com/...",
    quantity: 1
  }
});
```

## Limiti intenzionali

FastBuyTicket non aggira Queue-it, CAPTCHA o sistemi anti-bot. Con il pagamento automatico, compila i dati della carta ma richiede sempre la conferma finale manuale per sicurezza.
