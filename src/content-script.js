let observer = null;
let clicked = false;
let scanDeadline = 0;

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
  if (!isCiaoticketsPage()) {
    return { ok: false, clicked: false, error: "Questa pagina non e Ciaotickets." };
  }

  scanDeadline = Date.now() + safeConfig.scanMinutes * 60 * 1000;

  if (isQueuePage()) {
    return { ok: true, clicked: false, action: "Queue-it rilevata: attendo il turno senza aggirarla" };
  }

  fillQuantity(safeConfig.quantity);

  if (safeConfig.mode === "open-only") {
    return { ok: true, clicked: false, action: "pagina aperta" };
  }

  const immediate = clickBestCandidate(safeConfig);
  if (immediate.clicked) return immediate;

  startScanner(safeConfig);
  return { ok: true, clicked: false, action: "scanner attivo" };
}

function startScanner(config) {
  stopScanner();
  observer = new MutationObserver(() => {
    if (clicked || Date.now() > scanDeadline) {
      stopScanner();
      return;
    }
    clickBestCandidate(config);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
}

function stopScanner() {
  if (observer) observer.disconnect();
  observer = null;
}

function clickBestCandidate(config) {
  if (clicked) return { ok: true, clicked: false, action: "gia eseguito" };
  if (looksLikeProtectedStep()) return { ok: true, clicked: false, action: "step protetto: intervento umano" };

  const candidate = getBestCandidate(config);
  if (!candidate) return { ok: true, clicked: false, action: "nessun pulsante utile trovato" };

  clicked = true;
  stopScanner();
  candidate.element.removeAttribute("target");
  candidate.element.scrollIntoView({ block: "center", inline: "center" });
  candidate.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));

  return {
    ok: true,
    clicked: true,
    action: `click: ${candidate.text || candidate.href || candidate.element.tagName.toLowerCase()}`
  };
}

function isCiaoticketsPage() {
  return ["www.ciaotickets.com", "shop.ciaotickets.com", "ciaotickets.queue-it.net"].includes(location.hostname);
}

function isQueuePage() {
  return location.hostname === "ciaotickets.queue-it.net" || normalizeText(document.body?.innerText || "").includes("queue-it");
}

function getBestCandidate(config) {
  const positives = toKeywordList(config.positiveKeywords);
  const negatives = toKeywordList(config.negativeKeywords);
  const elements = Array.from(
    document.querySelectorAll("a[href], button, input[type='button'], input[type='submit'], [role='button']")
  );

  const scored = elements
    .map((element) => {
      const text = getElementText(element);
      return { element, text, href: element.href || element.getAttribute("href") || "", score: scoreElement(element, text, positives, negatives) };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored[0] || null;
}

function scoreElement(element, text, positives, negatives) {
  if (!isVisible(element) || isDisabled(element)) return 0;
  if (negatives.some((keyword) => text.includes(keyword))) return 0;

  const href = normalizeText(element.href || element.getAttribute("href") || "");
  let score = 0;
  for (const keyword of positives) {
    if (text.includes(keyword)) score += 4;
    if (href.includes(keyword)) score += 2;
  }
  if (element.tagName === "A" && href) score += 1;
  if (element.tagName === "BUTTON") score += 1;
  return score >= 4 ? score : 0;
}

function fillQuantity(quantity) {
  const fields = Array.from(document.querySelectorAll("select, input[type='number']"));
  for (const field of fields) {
    if (!isVisible(field) || isDisabled(field)) continue;
    const label = getNearbyText(field);
    if (!/(quantita|qty|quantity|numero|biglietti|tickets)/i.test(label)) continue;

    field.value = String(quantity);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function looksLikeProtectedStep() {
  const pageText = normalizeText(document.body?.innerText || "");
  const protectedWords = [
    "captcha",
    "recaptcha",
    "3-d secure",
    "3d secure",
    "otp",
    "cvv",
    "cvc",
    "pagamento",
    "payment",
    "paga",
    "carta di credito",
    "conferma ordine",
    "conferma acquisto",
    "place order"
  ];
  return protectedWords.some((word) => pageText.includes(normalizeText(word)));
}

function normalizeConfig(config) {
  return {
    quantity: Math.max(1, Math.min(10, Number.parseInt(config?.quantity, 10) || 1)),
    mode: config?.mode === "open-only" ? "open-only" : "assist",
    scanMinutes: Math.max(1, Math.min(30, Number.parseInt(config?.scanMinutes, 10) || 10)),
    positiveKeywords: config?.positiveKeywords || "",
    negativeKeywords: config?.negativeKeywords || ""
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
