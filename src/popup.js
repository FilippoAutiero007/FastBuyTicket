const fields = [
  "ticketUrl", "label", "quantity", "mode", "scanMinutes",
  "positiveKeywords", "negativeKeywords",
  "autoCheckout", "bypassConfirmation", "cardNumber", "cardExpiry", "cardCvv", "cardName", "cardEmail"
];

document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("start").addEventListener("click", start);
  document.getElementById("save").addEventListener("click", save);
  document.getElementById("reset").addEventListener("click", reset);

  await render();
  setInterval(render, 1000);
});

async function start() {
  const config = readConfig();
  const response = await chrome.runtime.sendMessage({ type: "START_FAST_BUY", config });
  showMessage(response.ok ? "Avvio completato." : response.error || "Errore avvio.");
  await render();
}

async function save() {
  const response = await chrome.runtime.sendMessage({ type: "SAVE_CONFIG", config: readConfig() });
  showMessage(response.ok ? "Configurazione salvata." : response.error || "Errore salvataggio.");
  await render();
}

async function reset() {
  const response = await chrome.runtime.sendMessage({ type: "RESET_PURCHASE_STATE" });
  showMessage(response.ok ? "Stato azzerato." : response.error || "Errore reset.");
  await render();
}

async function render() {
  const response = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  const state = response.state;
  const config = response.config;

  for (const id of fields) {
    const element = document.getElementById(id);
    if (document.activeElement === element) continue;
    
    if (element.type === "checkbox") {
      element.checked = config[id] ?? false;
    } else {
      element.value = config[id] ?? "";
    }
  }

  document.getElementById("status").textContent = state.lastStatus || "in attesa";
  document.getElementById("tab").textContent = state.activeTabId ? `tab ${state.activeTabId}` : "-";
  document.getElementById("cooldown").textContent = formatCooldown(state.cooldownUntil);
  document.getElementById("action").textContent = state.lastAction || state.lastError || "-";
}

function readConfig() {
  const config = {};
  for (const id of fields) {
    const element = document.getElementById(id);
    if (element.type === "checkbox") {
      config[id] = element.checked;
    } else {
      config[id] = element.value;
    }
  }
  return config;
}

function showMessage(text) {
  document.getElementById("message").textContent = text;
}

function formatCooldown(cooldownUntil) {
  if (!cooldownUntil) return "-";
  const remaining = new Date(cooldownUntil).getTime() - Date.now();
  if (remaining <= 0) return "terminato";
  const seconds = Math.ceil(remaining / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}
