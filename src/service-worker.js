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
  lastError: null,
  escrowStatus: "none",
  escrowIntentId: null,
  ticketPrice: 0,
  conciergeFee: 0,
  totalHold: 0
};

const initialConfig = {
  ticketUrl: "",
  label: "Biglietto Evento",
  quantity: 1,
  ticketPrice: 50.0,
  escrowBackendUrl: "http://localhost:3000/api/escrow",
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
    return startFastBuy(message.config, message.type === "START_FAST_BUY");
  }

  if (message.type === "CIRCUIT_EVENT") {
    return handleCircuitEvent(message.eventType, message.payload);
  }

  if (message.type === "GET_STATE") {
    return { ok: true, state: await getState(), config: await getConfig() };
  }

  if (message.type === "SAVE_CONFIG") {
    const config = normalizeConfig(message.config);
    await setConfig(config);
    return { ok: true, config };
  }

  if (message.type === "STOP_FAST_BUY") {
    const state = await getState();
    const config = await getConfig();

    if (state.activeTabId) {
      try {
        await sendToTab(state.activeTabId, { type: "STOP_PURCHASE_FLOW" });
      } catch (e) {
        // Tab might already be closed
      }
    }

    if (state.escrowIntentId && config.escrowBackendUrl && state.escrowStatus === "held") {
      try {
        await callEscrowApi(config.escrowBackendUrl, "/cancel", {
          intentId: state.escrowIntentId,
          reason: "user_stopped"
        });
      } catch (e) {
        console.error("Errore cancellazione escrow:", e);
      }
    }

    await setState({
      ...state,
      runStarted: false,
      escrowStatus: state.escrowStatus === "held" ? "canceled" : state.escrowStatus,
      cooldownUntil: null,
      lastStatus: "Radar interrotto manualmente",
      lastAction: "Monitoraggio arrestato dall'utente. Plafond sbloccato."
    });

    return { ok: true, state: await getState() };
  }

  if (message.type === "RESET_PURCHASE_STATE") {
    const state = await getState();
    const config = await getConfig();

    if (state.activeTabId) {
      try {
        await sendToTab(state.activeTabId, { type: "STOP_PURCHASE_FLOW" });
      } catch (e) {}
    }

    if (state.escrowIntentId && config.escrowBackendUrl && state.escrowStatus === "held") {
      try {
        await callEscrowApi(config.escrowBackendUrl, "/cancel", {
          intentId: state.escrowIntentId,
          reason: "reset_manual"
        });
      } catch (e) {}
    }

    await setState({ ...initialState, cooldownUntil: null, lastStatus: "reset manuale" });
    return { ok: true, state: await getState() };
  }

  return { ok: false, error: `Tipo messaggio non supportato: ${message.type}` };
}

async function callEscrowApi(baseUrl, endpoint, body) {
  const url = `${baseUrl.replace(/\/$/, "")}${endpoint}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return res.json();
}

async function handleCircuitEvent(eventType, payload) {
  const state = await getState();
  const config = await getConfig();

  if (eventType === "CART_LOCKED") {
    await setState({
      ...(await getState()),
      lastStatus: `Carrello bloccato (${payload?.circuit || "Circuito"})!`,
      lastAction: payload?.timeLeft ? `Timer: ${payload.timeLeft}` : "Posto riservato nel carrello"
    });
    await notify("Posto Riservato!", "Il biglietto è nel carrello. Procedo al completamento.");
    return { ok: true };
  }

  if (eventType === "ORDER_COMPLETED") {
    if (state.escrowIntentId && config.escrowBackendUrl) {
      try {
        await callEscrowApi(config.escrowBackendUrl, "/capture", {
          intentId: state.escrowIntentId,
          orderId: payload?.orderId || "ORD-COMPLETED"
        });
      } catch (e) {
        console.error("Errore capture escrow:", e);
      }
    }
    await setState({
      ...(await getState()),
      runStarted: false,
      escrowStatus: "captured",
      cooldownUntil: null,
      lastStatus: "Acquisto completato con successo!",
      lastAction: `Ordine ${payload?.orderId || "confermato"}. Plafond e fee catturati.`
    });
    await notify("Acquisto Riuscito!", "Biglietto confermato e acquisto completato con successo!");
    return { ok: true };
  }

  if (eventType === "SOLD_OUT") {
    if (state.escrowIntentId && config.escrowBackendUrl) {
      try {
        await callEscrowApi(config.escrowBackendUrl, "/cancel", {
          intentId: state.escrowIntentId,
          reason: "sold_out"
        });
      } catch (e) {
        console.error("Errore cancellazione escrow:", e);
      }
    }
    await setState({
      ...(await getState()),
      runStarted: false,
      escrowStatus: "canceled",
      cooldownUntil: null,
      lastStatus: "Sold Out: plafond rilasciato (0€ addebitati)",
      lastAction: "Evento esaurito. Nessun addebito effettuato."
    });
    await notify("Biglietti Esauriti", "Disponibilità terminata. Il plafond è stato sbloccato al 100% (0€ addebitati).");
    return { ok: true };
  }

  return { ok: true };
}

async function startFastBuy(configPatch, isManual = false) {
  const now = new Date();
  const state = await getState();
  const config = normalizeConfig({ ...(await getConfig()), ...(configPatch || {}) });

  if (isBlocked(state, now, isManual)) {
    return { ok: true, skipped: true, reason: "cooldown_or_run_started", state };
  }

  if (!config.ticketUrl || !isAllowedTicketUrl(config.ticketUrl)) {
    const error = "Inserisci un link valido (Ciaotickets, TicketOne, Ticketmaster, Vivaticket o Localhost Sandbox).";
    await setState({ ...state, lastStatus: "link non supportato", lastError: error });
    return { ok: false, error };
  }

  // Pre-authorization Escrow (Stripe Hold)
  let escrowData = {
    escrowStatus: "none",
    escrowIntentId: null,
    conciergeFee: 0,
    totalHold: 0
  };

  if (config.escrowBackendUrl && config.ticketPrice > 0) {
    try {
      const preauth = await callEscrowApi(config.escrowBackendUrl, "/preauth", {
        ticketPrice: config.ticketPrice * config.quantity,
        userEmail: config.cardEmail || "user@example.com"
      });
      if (preauth && preauth.ok) {
        escrowData = {
          escrowStatus: "held",
          escrowIntentId: preauth.intentId,
          conciergeFee: preauth.conciergeFee,
          totalHold: preauth.totalHold
        };
      }
    } catch (e) {
      console.warn("Escrow API non raggiungibile o offline:", e);
    }
  }

  await setConfig(config);
  await setState({
    ...state,
    ...escrowData,
    runStarted: true,
    ticketLabel: config.label,
    lastSignalAt: now.toISOString(),
    lastStatus: escrowData.escrowStatus === "held"
      ? `Plafond pre-autorizzato (€${escrowData.totalHold}). Ricerca biglietto...`
      : "apertura link biglietto",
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
  next.ticketPrice = Math.max(0, parseFloat(next.ticketPrice) || 50.0);
  next.escrowBackendUrl = String(next.escrowBackendUrl || "http://localhost:3000/api/escrow").trim();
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

function isAllowedTicketUrl(value) {
  try {
    const hostname = new URL(value).hostname;
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.includes("ciaotickets.com") ||
      hostname.includes("ciaotickets.queue-it.net") ||
      hostname.includes("ticketone.it") ||
      hostname.includes("ticketmaster.it") ||
      hostname.includes("ticketmaster.com") ||
      hostname.includes("vivaticket.com") ||
      hostname.includes("vivaticket.it")
    );
  } catch {
    return false;
  }
}

function isBlocked(state, now, isManual = false) {
  if (state.runStarted) return true;
  if (isManual) return false;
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
      files: ["src/adapters.js", "src/content-script.js"]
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
