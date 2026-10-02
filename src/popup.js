const fields = [
  "ticketUrl", "label", "quantity", "ticketPrice", "escrowBackendUrl", "mode", "scanMinutes",
  "positiveKeywords", "negativeKeywords",
  "autoCheckout", "bypassConfirmation", "cardNumber", "cardExpiry", "cardCvv", "cardName", "cardEmail"
];

document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("start").addEventListener("click", handleStartStop);
  document.getElementById("save").addEventListener("click", save);
  document.getElementById("reset").addEventListener("click", reset);

  // Dynamic fee calculation listeners
  const priceInput = document.getElementById("ticketPrice");
  const quantityInput = document.getElementById("quantity");
  const urlInput = document.getElementById("ticketUrl");

  if (priceInput) priceInput.addEventListener("input", updateFeeCalculation);
  if (quantityInput) quantityInput.addEventListener("input", updateFeeCalculation);
  if (urlInput) urlInput.addEventListener("input", () => detectCircuit(urlInput.value));

  await render();
  updateFeeCalculation();
  if (urlInput && urlInput.value) detectCircuit(urlInput.value);

  setInterval(render, 1000);
});

function calculateConciergeFee(ticketPrice) {
  const price = Number(ticketPrice) || 0;
  if (price <= 50) {
    return 6.0;
  } else if (price <= 120) {
    return 12.0;
  } else {
    const pct = price * 0.1;
    return Math.min(25.0, Math.round(pct * 100) / 100);
  }
}

function updateFeeCalculation() {
  const priceEl = document.getElementById("ticketPrice");
  const qtyEl = document.getElementById("quantity");
  
  const unitPrice = parseFloat(priceEl?.value) || 0;
  const qty = parseInt(qtyEl?.value, 10) || 1;
  const subtotal = unitPrice * qty;
  const fee = calculateConciergeFee(subtotal);
  const totalHold = subtotal + fee;

  const qtyDisplay = document.getElementById("calcQuantity");
  if (qtyDisplay) qtyDisplay.textContent = qty;

  const subtotalDisplay = document.getElementById("calcSubtotal");
  if (subtotalDisplay) subtotalDisplay.textContent = `€${subtotal.toFixed(2)}`;

  const feeDisplay = document.getElementById("calcFee");
  if (feeDisplay) feeDisplay.textContent = `€${fee.toFixed(2)}`;

  const totalDisplay = document.getElementById("calcTotalHold");
  if (totalDisplay) totalDisplay.textContent = `€${totalHold.toFixed(2)}`;
}

function detectCircuit(url) {
  const badge = document.getElementById("detectedCircuitBadge");
  const pills = document.querySelectorAll(".circuit-pill");
  pills.forEach(p => p.classList.remove("active"));

  if (!url) {
    if (badge) badge.textContent = "Incolla URL evento";
    return;
  }

  let circuit = null;
  const lower = url.toLowerCase();

  if (lower.includes("localhost") || lower.includes("127.0.0.1")) {
    circuit = "mock";
    if (badge) badge.textContent = "🟢 Sandbox Mock";
  } else if (lower.includes("ticketone.it")) {
    circuit = "ticketone";
    if (badge) badge.textContent = "🔵 TicketOne";
  } else if (lower.includes("ticketmaster.")) {
    circuit = "ticketmaster";
    if (badge) badge.textContent = "🟣 Ticketmaster";
  } else if (lower.includes("ciaotickets.com")) {
    circuit = "ciaotickets";
    if (badge) badge.textContent = "🟠 Ciaotickets";
  } else if (lower.includes("vivaticket.")) {
    circuit = "vivaticket";
    if (badge) badge.textContent = "🔴 Vivaticket";
  } else {
    if (badge) badge.textContent = "🌐 Circuito Sconosciuto";
  }

  if (circuit) {
    const pill = document.querySelector(`.circuit-pill[data-circuit="${circuit}"]`);
    if (pill) pill.classList.add("active");
  }
}

async function handleStartStop() {
  const stateRes = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  if (stateRes?.state?.runStarted) {
    const response = await chrome.runtime.sendMessage({ type: "STOP_FAST_BUY" });
    showMessage(response.ok ? "Assistente fermato. Plafond sbloccato." : response.error || "Errore arresto.");
  } else {
    const config = readConfig();
    const response = await chrome.runtime.sendMessage({ type: "START_FAST_BUY", config });
    showMessage(response.ok ? "Assistente avviato! Plafond autorizzato." : response.error || "Errore avvio.");
  }
  await render();
}

async function start() {
  return handleStartStop();
}

async function save() {
  const response = await chrome.runtime.sendMessage({ type: "SAVE_CONFIG", config: readConfig() });
  showMessage(response.ok ? "Configurazione salvata con successo." : response.error || "Errore salvataggio.");
  await render();
}

async function reset() {
  const response = await chrome.runtime.sendMessage({ type: "RESET_PURCHASE_STATE" });
  showMessage(response.ok ? "Stato e plafond azzerati." : response.error || "Errore reset.");
  await render();
}

async function render() {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  const state = response.state || {};
  const config = response.config || {};

  for (const id of fields) {
    const element = document.getElementById(id);
    if (!element || document.activeElement === element) continue;
    
    if (element.type === "checkbox") {
      element.checked = config[id] ?? false;
    } else {
      element.value = config[id] ?? "";
    }
  }

  if (config.ticketUrl && !document.activeElement?.id?.includes("ticketUrl")) {
    detectCircuit(config.ticketUrl);
  }

  updateFeeCalculation();

  // Status & indicators
  const statusEl = document.getElementById("status");
  if (statusEl) statusEl.textContent = state.lastStatus || "in attesa";

  const tabEl = document.getElementById("tab");
  if (tabEl) tabEl.textContent = state.activeTabId ? `tab ${state.activeTabId}` : "-";

  const cooldownEl = document.getElementById("cooldown");
  if (cooldownEl) cooldownEl.textContent = formatCooldown(state.cooldownUntil);

  const actionEl = document.getElementById("action");
  if (actionEl) actionEl.textContent = state.lastAction || state.lastError || "-";

  // System Badge & Indicator Dot
  const systemBadge = document.getElementById("systemBadge");
  const dot = document.getElementById("statusIndicator");
  const escrowBadge = document.getElementById("escrowBadge");
  const escrowEl = document.getElementById("escrowStatus");

  // Workflow Stepper elements
  const s1 = document.getElementById("step1");
  const s2 = document.getElementById("step2");
  const s3 = document.getElementById("step3");
  const s4 = document.getElementById("step4");
  const l1 = document.getElementById("line1");
  const l2 = document.getElementById("line2");
  const l3 = document.getElementById("line3");

  const isCartLocked = (state.lastStatus && state.lastStatus.toLowerCase().includes("carrello")) || false;
  const isCompleted = state.escrowStatus === "captured";
  const isCanceled = state.escrowStatus === "canceled";
  const isRunning = Boolean(state.runStarted);

  // Update Stepper
  [s1, s2, s3, s4].forEach(s => s && s.classList.remove("active", "completed"));
  [l1, l2, l3].forEach(l => l && l.classList.remove("completed"));

  if (isCompleted) {
    if (s1) s1.classList.add("completed");
    if (l1) l1.classList.add("completed");
    if (s2) s2.classList.add("completed");
    if (l2) l2.classList.add("completed");
    if (s3) s3.classList.add("completed");
    if (l3) l3.classList.add("completed");
    if (s4) s4.classList.add("active", "completed");
  } else if (isCanceled) {
    if (s1) s1.classList.add("completed");
    if (l1) l1.classList.add("completed");
    if (s2) s2.classList.add("completed");
    if (s4) s4.classList.add("active");
  } else if (isCartLocked) {
    if (s1) s1.classList.add("completed");
    if (l1) l1.classList.add("completed");
    if (s2) s2.classList.add("completed");
    if (l2) l2.classList.add("completed");
    if (s3) s3.classList.add("active");
  } else if (isRunning) {
    if (s1) s1.classList.add("completed");
    if (l1) l1.classList.add("completed");
    if (s2) s2.classList.add("active");
  } else {
    if (s1) s1.classList.add("active");
  }

  // Update Badges & Pulse
  if (dot) {
    dot.className = "pulse-dot";
    if (isCompleted) dot.classList.add("success");
    else if (isCartLocked) dot.classList.add("locked");
    else if (isRunning) dot.classList.add("pulsing");
  }

  if (systemBadge) {
    systemBadge.className = "status-pill";
    if (isCompleted) {
      systemBadge.className = "status-pill success";
      systemBadge.textContent = "COMPLETATO";
    } else if (isCartLocked) {
      systemBadge.className = "status-pill locked";
      systemBadge.textContent = "POSTO BLOCCATO";
    } else if (isRunning) {
      systemBadge.className = "status-pill active";
      systemBadge.textContent = "RADAR ATTIVO";
    } else {
      systemBadge.className = "status-pill idle";
      systemBadge.textContent = "STANDBY";
    }
  }

  // Escrow status badge & text
  if (escrowBadge && escrowEl) {
    escrowBadge.className = "escrow-pill";
    if (state.escrowStatus === "held") {
      escrowBadge.className = "escrow-pill held";
      escrowBadge.textContent = "Plafond Congelato";
      escrowEl.textContent = `Bloccato: €${state.totalHold} (Fee: €${state.conciergeFee})`;
    } else if (state.escrowStatus === "captured") {
      escrowBadge.className = "escrow-pill captured";
      escrowBadge.textContent = "Acquisto Confermato";
      escrowEl.textContent = `Catturato (€${state.totalHold})`;
    } else if (state.escrowStatus === "canceled") {
      escrowBadge.className = "escrow-pill canceled";
      escrowBadge.textContent = "Rilasciato 100%";
      escrowEl.textContent = `Rilasciato 100% (0,00€ addebitati)`;
    } else {
      escrowBadge.className = "escrow-pill none";
      escrowBadge.textContent = "Nessun blocco";
      escrowEl.textContent = `In standby`;
    }
  }

  // Action Button Start/Stop Toggle
  const startBtn = document.getElementById("start");
  if (startBtn) {
    if (isRunning) {
      startBtn.innerHTML = '<span class="btn-icon">🛑</span><span class="btn-text">Interrompi Radar</span>';
      startBtn.classList.remove("btn-primary");
      startBtn.classList.add("btn-danger");
    } else {
      startBtn.innerHTML = '<span class="btn-icon">⚡</span><span class="btn-text">Avvia Assistente</span>';
      startBtn.classList.add("btn-primary");
      startBtn.classList.remove("btn-danger");
    }
  }
}

function readConfig() {
  const config = {};
  for (const id of fields) {
    const element = document.getElementById(id);
    if (!element) continue;
    if (element.type === "checkbox") {
      config[id] = element.checked;
    } else if (element.type === "number") {
      config[id] = parseFloat(element.value) || 0;
    } else {
      config[id] = element.value;
    }
  }
  return config;
}

function showMessage(text) {
  const msgEl = document.getElementById("message");
  if (msgEl) {
    msgEl.textContent = text;
    setTimeout(() => {
      if (msgEl.textContent === text) msgEl.textContent = "";
    }, 4000);
  }
}

function formatCooldown(cooldownUntil) {
  if (!cooldownUntil) return "-";
  const remaining = new Date(cooldownUntil).getTime() - Date.now();
  if (remaining <= 0) return "terminato";
  const seconds = Math.ceil(remaining / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}
