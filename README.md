# FastBuyTicket

Estensione Chrome MV3 specifica per Ciaotickets.

FastBuyTicket apre rapidamente un link Ciaotickets, controlla la comparsa di pulsanti come `ACQUISTA`, entra nello shop o nella coda Queue-it quando il link e disponibile, prova a impostare la quantita e continua nei passaggi non sensibili come `AGGIUNGI`, `CONTINUA` o `PROCEDI`. Si ferma prima di pagamento, CAPTCHA, OTP, 3-D Secure, CVV/CVC o conferma finale ordine.

## Uso

1. Apri `chrome://extensions`.
2. Attiva `Modalita sviluppatore`.
3. Clicca `Carica estensione non pacchettizzata`.
4. Seleziona questa cartella:
   `C:\Users\pippo\OneDrive\Desktop\FastBuyTicket`
5. Fai login su Ciaotickets prima dell'avvio, se l'evento lo richiede.
6. Apri l'estensione, incolla il link Ciaotickets del biglietto e premi `Avvia`.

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

FastBuyTicket non aggira Queue-it, CAPTCHA o sistemi anti-bot e non preme pulsanti di pagamento o conferma finale ordine. Serve ad arrivare il piu velocemente possibile al punto in cui devi completare tu.
