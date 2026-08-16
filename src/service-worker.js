const COOLDOWN_MS = 5 * 60 * 1000;
const STATE_KEY = "fastBuyTicketState";
const CONFIG_KEY = "fastBuyTicketConfig";

const initialState = {
  runStarted: false,
  activeTabId: null,
  ticketLabel: null,
  startedAt: null,
  cooldownUntil: null,
  lastSignalAt: null,
  lastStatus: "in attesa",
  lastAction: null,
  lastError: null
};

const initialConfig = {
  ticketUrl: "",
  label: "Biglietto Ciaotickets",
  quantity: 1,
  mode: "assist",
  scanMinutes: 10,
  positiveKeywords:
    "acquista, compra, prenota, seleziona, biglietti, abbonamento, procedi, continua, avanti, aggiungi, carrello",
  negativeKeywords:
    "disponibilita terminata, non disponibile, esaurito, sold out, terminata, conferma ordine, conferma acquisto, captcha, verifica, cvv, cvc, otp, 3-d secure",
  autoCheckout: false,
  bypassConfirmation: false,
  cardNumber: "",
  cardExpiry: "",
  cardCvv: "",
  cardName: "",
  cardEmail: ""
};

chrome.runtime.onInstalled.addListener(async () => {
  await setState({ ...initialState, ...(await getState()) });
  await setConfig({ ...initialConfig, ...(await getConfig()) });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleRuntimeMessage(message)
    .then(sendResponse)
    .catch((error) => sendResponse({ ok: false, error: String(error?.message || error) }));
  return true;
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status !== "complete") return;

  const state = await getState();
  if (!state.runStarted || state.activeTabId !== tabId) return;

  const config = await getConfig();
  const result = await sendToTab(tabId, {
    type: "RUN_FAST_BUY",
    config
  }).catch((error) => ({ ok: false, error: String(error?.message || error) }));

  await setState({
    ...(await getState()),
    lastStatus: result?.clicked 
      ? config.autoCheckout 
        ? "dati carta compilati: verifica e conferma"
        : "azione eseguita, completa tu checkout"
      : "monitoraggio attivo",
    lastAction: result?.action || null,
    lastError: result?.error || null
  });
});

async function handleRuntimeMessage(message) {
  if (!message || typeof message !== "object") return { ok: false, error: "Messaggio non valido" };

  if (message.type === "availability_signal" || message.type === "START_FAST_BUY") {
    return startFastBuy(message.config);
  }

  if (message.type === "GET_STATE") {
    return { ok: true, state: await getState(), config: await getConfig() };
  }

  if (message.type === "SAVE_CONFIG") {
    const config = normalizeConfig(message.config);
    await setConfig(config);
    return { ok: true, config };
  }

  if (message.type === "RESET_PURCHASE_STATE") {
    await setState({ ...initialState, lastStatus: "reset manuale" });
    return { ok: true, state: await getState() };
  }

  return { ok: false, error: `Tipo messaggio non supportato: ${message.type}` };
}

async function startFastBuy(configPatch) {
  const now = new Date();
  const state = await getState();
  const config = normalizeConfig({ ...(await getConfig()), ...(configPatch || {}) });

  if (isBlocked(state, now)) {
    return { ok: true, skipped: true, reason: "cooldown_or_run_started", state };
  }

  if (!config.ticketUrl || !isAllowedCiaoticketsUrl(config.ticketUrl)) {
    const error = "Inserisci un link valido di Ciaotickets.";
    await setState({ ...state, lastStatus: "link Ciaotickets non valido", lastError: error });
    return { ok: false, error };
  }

  await setConfig(config);
  await setState({
    ...state,
    runStarted: true,
    ticketLabel: config.label,
    lastSignalAt: now.toISOString(),
    lastStatus: "apertura link biglietto",
    lastAction: null,
    lastError: null
  });

  const tab = await openOrFocusTicketTab(config.ticketUrl);
  if (!tab?.id) {
    await setState({ ...(await getState()), lastStatus: "impossibile aprire la tab" });
    return { ok: false, error: "Impossibile aprire la tab." };
  }

  await setState({
    ...(await getState()),
    activeTabId: tab.id,
    startedAt: now.toISOString(),
    cooldownUntil: new Date(now.getTime() + COOLDOWN_MS).toISOString(),
    lastStatus: "monitoraggio attivo"
  });

  const result = await sendToTab(tab.id, { type: "RUN_FAST_BUY", config });

  await chrome.tabs.update(tab.id, { active: true });
  if (tab.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true });

  await setState({
    ...(await getState()),
    lastStatus: result?.clicked 
      ? config.autoCheckout 
        ? "dati carta compilati: verifica e conferma"
        : "azione eseguita, completa tu checkout"
      : "monitoraggio avviato",
    lastAction: result?.action || null,
    lastError: result?.error || null
  });

  await notify(
    "FastBuyTicket avviato",
    result?.clicked
      ? config.autoCheckout 
        ? "Dati carta compilati automaticamente. Verifica e conferma il pagamento."
        : "Sto proseguendo nei passaggi sicuri. Completa tu pagamento, CAPTCHA e conferma finale."
      : "Sto monitorando la pagina del biglietto."
  );

  return { ok: true, started: true, tabId: tab.id, result, state: await getState() };
}

async function openOrFocusTicketTab(ticketUrl) {
  const normalized = stripHash(ticketUrl);
  const tabs = await chrome.tabs.query({});
  const existing = tabs.find((candidate) => stripHash(candidate.url) === normalized);
  if (existing?.id) return chrome.tabs.update(existing.id, { active: true });
  return chrome.tabs.create({ url: ticketUrl, active: true });
}

function normalizeConfig(config) {
  const next = { ...initialConfig, ...(config || {}) };
  next.ticketUrl = normalizeUrl(next.ticketUrl);
  next.label = String(next.label || "Biglietto").trim() || "Biglietto";
  next.quantity = Math.max(1, Math.min(10, Number.parseInt(next.quantity, 10) || 1));
  next.mode = next.mode === "open-only" ? "open-only" : "assist";
  next.scanMinutes = Math.max(1, Math.min(30, Number.parseInt(next.scanMinutes, 10) || 10));
  next.autoCheckout = Boolean(next.autoCheckout);
  next.cardNumber = String(next.cardNumber || "").trim();
  next.cardExpiry = String(next.cardExpiry || "").trim();
  next.cardCvv = String(next.cardCvv || "").trim();
  next.cardName = String(next.cardName || "").trim();
  next.cardEmail = String(next.cardEmail || "").trim();
  return next;
}

function normalizeUrl(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  try {
    return new URL(text).toString();
  } catch {
    return "";
  }
}

function isAllowedCiaoticketsUrl(value) {
  try {
    const hostname = new URL(value).hostname;
    return ["www.ciaotickets.com", "shop.ciaotickets.com", "ciaotickets.queue-it.net"].includes(hostname);
  } catch {
    return false;
  }
}

function isBlocked(state, now) {
  if (state.runStarted) return true;
  if (!state.cooldownUntil) return false;
  return new Date(state.cooldownUntil).getTime() > now.getTime();
}

function stripHash(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return String(url).replace(/#.*$/, "").replace(/\/$/, "");
  }
}

async function sendToTab(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["src/content-script.js"]
    });
    return chrome.tabs.sendMessage(tabId, message);
  }
}

async function getState() {
  const data = await chrome.storage.local.get(STATE_KEY);
  return { ...initialState, ...(data[STATE_KEY] || {}) };
}

async function setState(state) {
  await chrome.storage.local.set({ [STATE_KEY]: state });
}

async function getConfig() {
  const data = await chrome.storage.local.get(CONFIG_KEY);
  return { ...initialConfig, ...(data[CONFIG_KEY] || {}) };
}

async function setConfig(config) {
  await chrome.storage.local.set({ [CONFIG_KEY]: config });
}

async function notify(title, message) {
  await chrome.notifications.create({
    type: "basic",
    iconUrl: "src/icon-128.png",
    title,
    message
  });
}
