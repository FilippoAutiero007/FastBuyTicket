const MAX_SAFE_CLICKS = 8;
const CLICK_DELAY_MS = 700;

let observer = null;
let intervalId = null;
let scanDeadline = 0;
let lastClickAt = 0;
let safeClickCount = 0;
const clickedSignatures = new Set();
let currentConfig = null;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  Promise.resolve(handleMessage(message))
    .then(sendResponse)
    .catch((error) => sendResponse({ ok: false, error: String(error?.message || error) }));
  return true;
});

async function handleMessage(message) {
  if (!message || typeof message !== "object") return { ok: false, error: "Messaggio non valido" };

  if (message.type === "RUN_FAST_BUY") {
    return runFastBuy(message.config);
  }

  if (message.type === "STOP_PURCHASE_FLOW") {
    stopScanner();
    return { ok: true, stopped: true };
  }

  return { ok: false, error: `Tipo messaggio non supportato: ${message.type}` };
}

function runFastBuy(config) {
  const safeConfig = normalizeConfig(config);
  currentConfig = safeConfig;
  
  const adapter = typeof window.getActiveCircuitAdapter === "function"
    ? window.getActiveCircuitAdapter(location.href)
    : null;

  if (!adapter && !isCiaoticketsPage()) {
    return { ok: false, clicked: false, error: "Circuito non riconosciuto per questa pagina." };
  }

  scanDeadline = Date.now() + safeConfig.scanMinutes * 60 * 1000;

  // Queue detection
  if (adapter?.isQueuePage ? adapter.isQueuePage(document, location.href) : isQueuePage()) {
    stopScanner();
    notifyBackground("QUEUE_DETECTED", { circuit: adapter?.name || "Queue-it" });
    return { ok: true, clicked: false, action: "Queue-it rilevata: attendo il turno senza aggirarla" };
  }

  // Sold out detection
  if (adapter?.isSoldOut && adapter.isSoldOut(document)) {
    stopScanner();
    notifyBackground("SOLD_OUT", { circuit: adapter.name });
    return { ok: true, clicked: false, action: "Disponibilità terminata / Sold Out" };
  }

  // Cart reservation detection
  if (adapter?.isCartReserved) {
    const cartState = adapter.isCartReserved(document);
    if (cartState.reserved) {
      notifyBackground("CART_LOCKED", { circuit: adapter.name, timeLeft: cartState.timeLeft });
    }
  }

  // Set quantity
  if (adapter?.fillQuantity) {
    adapter.fillQuantity(document, safeConfig.quantity);
  } else {
    fillQuantity(safeConfig.quantity);
  }

  if (safeConfig.autoCheckout) {
    let paymentFilled = false;
    if (adapter?.fillPayment) {
      paymentFilled = adapter.fillPayment(document, safeConfig);
    } else {
      paymentFilled = fillPaymentFields(safeConfig);
    }
    if (paymentFilled) {
      setTimeout(() => clickBestCandidate(safeConfig, adapter), 500);
    }
  }

  if (safeConfig.mode === "open-only") {
    stopScanner();
    return { ok: true, clicked: false, action: "pagina aperta" };
  }

  const immediate = clickBestCandidate(safeConfig, adapter);
  startScanner(safeConfig, adapter);
  return immediate.clicked ? immediate : { ok: true, clicked: false, action: `Scanner attivo (${adapter?.name || "Multi-circuito"})` };
}

function notifyBackground(eventType, payload) {
  try {
    chrome.runtime.sendMessage({
      type: "CIRCUIT_EVENT",
      eventType,
      payload
    }).catch(() => {});
  } catch (e) {
    // Context invalidated or no listener
  }
}

// Global listeners for Mock sandbox custom events
window.addEventListener("fastbuy:cart_locked", (e) => {
  notifyBackground("CART_LOCKED", e.detail);
});

window.addEventListener("fastbuy:order_completed", (e) => {
  notifyBackground("ORDER_COMPLETED", e.detail);
});

function startScanner(config, adapter) {
  stopScanner();
  const tick = () => {
    if (Date.now() > scanDeadline || safeClickCount >= MAX_SAFE_CLICKS) {
      stopScanner();
      return;
    }

    const currentAdapter = adapter || (typeof window.getActiveCircuitAdapter === "function" ? window.getActiveCircuitAdapter(location.href) : null);

    // 1. Order Completed Detection
    if (currentAdapter?.isOrderCompleted && currentAdapter.isOrderCompleted(document)) {
      stopScanner();
      notifyBackground("ORDER_COMPLETED", { circuit: currentAdapter.name });
      return;
    }

    // 2. Queue detection
    if (currentAdapter?.isQueuePage ? currentAdapter.isQueuePage(document, location.href) : isQueuePage()) {
      stopScanner();
      notifyBackground("QUEUE_DETECTED", { circuit: currentAdapter?.name || "Queue-it" });
      return;
    }

    // 3. Sold out detection
    if (currentAdapter?.isSoldOut && currentAdapter.isSoldOut(document)) {
      stopScanner();
      notifyBackground("SOLD_OUT", { circuit: currentAdapter.name });
      return;
    }

    // 4. Cart reservation detection
    if (currentAdapter?.isCartReserved) {
      const cartState = currentAdapter.isCartReserved(document);
      if (cartState.reserved) {
        notifyBackground("CART_LOCKED", { circuit: currentAdapter.name, timeLeft: cartState.timeLeft });
      }
    }

    // 5. Quantity selector
    if (currentAdapter?.fillQuantity) {
      currentAdapter.fillQuantity(document, config.quantity);
    } else {
      fillQuantity(config.quantity);
    }

    // 6. Payment auto-fill if autoCheckout is enabled
    if (config.autoCheckout) {
      let paymentFilled = false;
      if (currentAdapter?.fillPayment) {
        paymentFilled = currentAdapter.fillPayment(document, config);
      } else {
        paymentFilled = fillPaymentFields(config);
      }
      if (paymentFilled && config.bypassConfirmation) {
        const finalBtn = currentAdapter?.findFinalSubmitButton ? currentAdapter.findFinalSubmitButton(document) : null;
        if (finalBtn && isVisible(finalBtn) && !isDisabled(finalBtn)) {
          clickCandidateElement(finalBtn, config, "conferma finale ordine");
          return;
        }
      }
    }

    clickBestCandidate(config, currentAdapter);
  };

  observer = new MutationObserver(tick);
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  intervalId = window.setInterval(tick, 900);
}

function stopScanner() {
  if (observer) observer.disconnect();
  if (intervalId) window.clearInterval(intervalId);
  observer = null;
  intervalId = null;
}

function clickBestCandidate(config, adapter) {
  if (Date.now() - lastClickAt < CLICK_DELAY_MS) {
    return { ok: true, clicked: false, action: "attesa breve tra click" };
  }

  if (looksLikeProtectedStep() && !config?.autoCheckout) {
    stopScanner();
    return { ok: true, clicked: false, action: "checkout protetto: intervento umano" };
  }

  const candidate = getBestCandidate(config, adapter);
  if (!candidate) return { ok: true, clicked: false, action: "nessun pulsante utile trovato" };

  return clickCandidateElement(candidate.element, config, candidate.text);
}

function clickCandidateElement(element, config, label) {
  const text = getElementText(element);
  const href = element.href || element.getAttribute("href") || "";
  const signature = getElementSignature(element, text, href);
  if (clickedSignatures.has(signature)) {
    return { ok: true, clicked: false, action: "pulsante gia premuto" };
  }

  clickedSignatures.add(signature);
  safeClickCount += 1;
  lastClickAt = Date.now();

  element.removeAttribute("target");
  element.scrollIntoView({ block: "center", inline: "center" });
  element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, view: window }));
  element.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, view: window }));
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));

  return {
    ok: true,
    clicked: true,
    action: `click ${safeClickCount}/${MAX_SAFE_CLICKS}: ${label || text || href || element.tagName.toLowerCase()}`
  };
}

function isCiaoticketsPage() {
  return ["www.ciaotickets.com", "shop.ciaotickets.com", "ciaotickets.queue-it.net"].includes(location.hostname);
}

function isQueuePage() {
  return location.hostname === "ciaotickets.queue-it.net" || normalizeText(document.body?.innerText || "").includes("queue-it");
}

function getBestCandidate(config, adapter) {
  // If adapter provides candidate buy buttons, evaluate them first
  if (adapter?.findBuyButtons) {
    try {
      const candidates = adapter.findBuyButtons(document);
      if (Array.isArray(candidates)) {
        for (const element of candidates) {
          if (isVisible(element) && !isDisabled(element)) {
            const text = getElementText(element);
            const href = element.href || element.getAttribute("href") || "";
            return { element, text, href, score: 100 };
          }
        }
      }
    } catch (e) {
      console.warn("FastBuyTicket: Errore findBuyButtons adapter:", e);
    }
  }

  const positives = toKeywordList(config?.positiveKeywords);
  const negatives = toKeywordList(config?.negativeKeywords);
  const elements = Array.from(
    document.querySelectorAll("a[href], button, input[type='button'], input[type='submit'], [role='button']")
  );

  const scored = elements
    .map((element) => {
      const text = getElementText(element);
      const href = element.href || element.getAttribute("href") || "";
      return { element, text, href, score: scoreElement(element, text, href, positives, negatives, config) };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored[0] || null;
}

function scoreElement(element, text, href, positives, negatives, config) {
  if (!isVisible(element) || isDisabled(element)) return 0;
  if (!config?.autoCheckout && isProtectedActionText(text)) return 0;
  if (negatives.some((keyword) => text.includes(keyword))) return 0;

  const normalizedHref = normalizeText(href);
  let score = 0;

  if (text === "acquista") score += 12;
  if (text.includes("acquista")) score += 10;
  if (text.includes("aggiungi")) score += 9;
  if (text.includes("seleziona")) score += 8;
  if (text.includes("continua")) score += 7;
  if (text.includes("procedi")) score += 6;
  if (text.includes("avanti")) score += 5;
  if (normalizedHref.includes("queue-it")) score += 12;
  if (normalizedHref.includes("shop.ciaotickets.com")) score += 5;

  for (const keyword of positives) {
    if (text.includes(keyword)) score += 3;
    if (normalizedHref.includes(keyword)) score += 1;
  }

  if (element.tagName === "A" && href) score += 1;
  if (element.tagName === "BUTTON") score += 1;
  return score >= 5 ? score : 0;
}

function fillQuantity(quantity) {
  const fields = Array.from(document.querySelectorAll("select, input[type='number']"));
  for (const field of fields) {
    if (!isVisible(field) || isDisabled(field)) continue;
    const label = getNearbyText(field);
    if (!/(quantita|qty|quantity|numero|biglietti|tickets|titoli|posti)/i.test(label)) continue;

    field.value = String(quantity);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function fillPaymentFields(config) {
  if (!config.autoCheckout) return false;
  
  let filled = false;

  const cardNumberFields = document.querySelectorAll(
    "input[name*='card' i][name*='number' i], input[id*='card' i][id*='number' i], input[autocomplete='cc-number'], input[name*='numero' i][name*='carta' i]"
  );
  for (const field of cardNumberFields) {
    if (isVisible(field) && !isDisabled(field) && config.cardNumber) {
      setInputValue(field, config.cardNumber.replace(/\s/g, ""));
      filled = true;
    }
  }

  const expiryFields = document.querySelectorAll(
    "input[name*='exp' i], input[id*='exp' i], input[autocomplete='cc-exp'], input[name*='scadenza' i], input[placeholder*='mm' i]"
  );
  for (const field of expiryFields) {
    if (isVisible(field) && !isDisabled(field) && config.cardExpiry) {
      setInputValue(field, config.cardExpiry);
      filled = true;
    }
  }

  const cvvFields = document.querySelectorAll(
    "input[name*='cvv' i], input[name*='cvc' i], input[id*='cvv' i], input[id*='cvc' i], input[autocomplete='cc-csc'], input[type='password']"
  );
  for (const field of cvvFields) {
    if (isVisible(field) && !isDisabled(field) && config.cardCvv) {
      setInputValue(field, config.cardCvv);
      filled = true;
    }
  }

  const nameFields = document.querySelectorAll(
    "input[name*='name' i][name*='card' i], input[id*='name' i][id*='card' i], input[autocomplete='cc-name'], input[name*='titolare' i]"
  );
  for (const field of nameFields) {
    if (isVisible(field) && !isDisabled(field) && config.cardName) {
      setInputValue(field, config.cardName);
      filled = true;
    }
  }

  const emailFields = document.querySelectorAll(
    "input[type='email'], input[name*='email' i], input[autocomplete='email']"
  );
  for (const field of emailFields) {
    if (isVisible(field) && !isDisabled(field) && config.cardEmail) {
      setInputValue(field, config.cardEmail);
      filled = true;
    }
  }

  return filled;
}

function setInputValue(field, value) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype, "value"
  ).set;
  nativeInputValueSetter.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
  field.dispatchEvent(new Event("blur", { bubbles: true }));
}

function looksLikeProtectedStep() {
  if (document.querySelector("iframe[src*='captcha'], iframe[src*='recaptcha'], .g-recaptcha")) return true;

  const sensitiveFields = Array.from(
    document.querySelectorAll(
      "input[name*='cvv' i], input[id*='cvv' i], input[name*='cvc' i], input[id*='cvc' i], input[name*='otp' i], input[id*='otp' i], input[autocomplete='cc-csc'], input[autocomplete='cc-number']"
    )
  );
  if (sensitiveFields.some((field) => isVisible(field))) return true;

  const visibleActions = Array.from(document.querySelectorAll("button, input[type='button'], input[type='submit'], [role='button']"))
    .filter((element) => isVisible(element))
    .map((element) => getElementText(element));

  return visibleActions.some(isProtectedActionText);
}

function isProtectedActionText(text) {
  return [
    "paga ora",
    "paga adesso",
    "conferma ordine",
    "conferma acquisto",
    "autorizza pagamento",
    "place order",
    "pay now",
    "complete order",
    "complete purchase"
  ].some((word) => text.includes(word));
}

function normalizeConfig(config) {
  return {
    quantity: Math.max(1, Math.min(10, Number.parseInt(config?.quantity, 10) || 1)),
    mode: config?.mode === "open-only" ? "open-only" : "assist",
    scanMinutes: Math.max(1, Math.min(30, Number.parseInt(config?.scanMinutes, 10) || 10)),
    positiveKeywords: config?.positiveKeywords || "",
    negativeKeywords: config?.negativeKeywords || "",
    autoCheckout: Boolean(config?.autoCheckout),
    cardNumber: String(config?.cardNumber || "").trim(),
    cardExpiry: String(config?.cardExpiry || "").trim(),
    cardCvv: String(config?.cardCvv || "").trim(),
    cardName: String(config?.cardName || "").trim(),
    cardEmail: String(config?.cardEmail || "").trim()
  };
}

function toKeywordList(value) {
  return String(value || "")
    .split(",")
    .map((keyword) => normalizeText(keyword))
    .filter(Boolean);
}

function getElementText(element) {
  return normalizeText(
    element.innerText ||
      element.textContent ||
      element.value ||
      element.getAttribute("aria-label") ||
      element.getAttribute("title") ||
      ""
  );
}

function getNearbyText(element) {
  const id = element.id ? document.querySelector(`label[for="${CSS.escape(element.id)}"]`)?.innerText : "";
  return [id, element.closest("label")?.innerText, element.parentElement?.innerText, element.getAttribute("name")]
    .filter(Boolean)
    .join(" ");
}

function getElementSignature(element, text, href) {
  const rect = element.getBoundingClientRect();
  return [
    element.tagName,
    text,
    href,
    Math.round(rect.top + window.scrollY),
    Math.round(rect.left + window.scrollX)
  ].join("|");
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function isDisabled(element) {
  return (
    element.disabled ||
    element.getAttribute("aria-disabled") === "true" ||
    element.classList.contains("disabled") ||
    element.closest("[aria-disabled='true'], .disabled")
  );
}

function isVisible(element) {
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
}
