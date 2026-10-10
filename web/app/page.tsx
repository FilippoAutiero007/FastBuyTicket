"use client";

import React, { useState } from "react";
import { SINGLE_LICENSE_PRODUCT } from "@/lib/tickets";
import { LicenseOrder } from "@/types/ticket";
import {
  Zap,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Download,
  CreditCard,
  Smartphone,
  ChevronRight,
  Sparkles,
  Copy,
  Check,
  Flame,
  CheckCircle,
} from "lucide-react";

export default function Home() {
  // Navigation / Checkout state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "apple_pay" | "google_pay" | "paypal">("card");
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<LicenseOrder | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Interactive Extension Demo State
  const [demoStep, setDemoStep] = useState<1 | 2 | 3 | 4>(2);
  const [demoStatus, setDemoStatus] = useState<"armed" | "radar" | "checkout">("armed");
  const [demoSelectedCircuit, setDemoSelectedCircuit] = useState("ticketone");

  const product = SINGLE_LICENSE_PRODUCT;

  const scrollToCheckout = () => {
    const checkoutEl = document.getElementById("checkout-section");
    if (checkoutEl) {
      checkoutEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleCopyLicenseKey = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2500);
  };

  const executeCheckout = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!fullName.trim() || !email.trim() || !email.includes("@")) {
      setErrorMsg("Inserisci un nome valido e un'email corretta per ricevere la licenza.");
      return;
    }

    setPaymentProcessing(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          buyer: { fullName, email },
          paymentMethod,
        }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        throw new Error(resData.error || "Transazione non riuscita");
      }

      setCompletedOrder(resData.data.order);
      const successEl = document.getElementById("checkout-section");
      if (successEl) {
        successEl.scrollIntoView({ behavior: "smooth" });
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "Errore durante il pagamento. Riprova.");
    } finally {
      setPaymentProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-[#f8fafc] flex flex-col selection:bg-indigo-500/40 selection:text-white">
      {/* 1. TOP HEADER & CIRCUIT SUPPORT BAR */}
      <header className="border-b border-[#334155]/80 bg-[#0f172a]/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center shadow-[0_0_16px_rgba(99,102,241,0.35)]">
                <span className="text-lg">⚡</span>
              </div>
              <div>
                <h1 className="font-black text-lg tracking-tight leading-none text-white">
                  FastBuy<span className="text-[#38bdf8]">Ticket</span>
                </h1>
                <p className="text-[11px] text-[#94a3b8] font-medium tracking-wide">
                  Personal Checkout Assistant
                </p>
              </div>
            </div>

            {/* Status Pill Live */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              SISTEMA LIVE
            </div>
          </div>

          {/* Circuit Pills Supported */}
          <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-medium text-[#94a3b8]">
            <span className="text-slate-500 mr-1 hidden md:inline">Circuiti compatibili:</span>
            {["Mock Sandbox", "TicketOne", "Ticketmaster", "Ciaotickets", "Vivaticket"].map((circuit) => (
              <span
                key={circuit}
                className="bg-[#1e293b] border border-[#334155] px-2.5 py-1 rounded-md text-[#f8fafc] hover:border-[#38bdf8]/50 transition-colors"
              >
                {circuit}
              </span>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <button
              onClick={scrollToCheckout}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-[0_0_16px_rgba(99,102,241,0.25)] transition-all cursor-pointer"
            >
              Ottieni Estensione
            </button>
          </div>
        </div>
      </header>

      {/* 2. GUARANTEE BANNER MATCHING EXTENSION */}
      <div className="bg-[#182234] border-b border-[#334155]/80 py-2.5 px-4 text-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-center gap-2.5 text-center text-slate-300">
          <span className="text-base">🛡️</span>
          <span>
            <strong className="text-white">Garanzia 100% No-Cure, No-Pay:</strong> Plafond pre-autorizzato con Stripe Hold. Se i biglietti sfumano o finiscono, il blocco decade all&apos;istante a costo zero (0,00€ addebitati).
          </span>
        </div>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-10 space-y-20">
        {/* 3. HERO SECTION WITH COPY & EXTENSION MOCKUP */}
        <section className="grid lg:grid-cols-12 gap-10 items-center pt-4">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold px-3 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Estensione Chrome Manifest V3 Ufficiale</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.15]">
              Acquista i tuoi biglietti <br className="hidden sm:inline" />
              prima del sold out.{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-[#38bdf8] to-emerald-400 bg-clip-text text-transparent">
                In automatico.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#94a3b8] max-w-xl mx-auto lg:mx-0 leading-relaxed">
              L&apos;estensione per browser che automatizza compilazione e checkout sui principali siti di ticketing al secondo esatto del drop. Zero code perse, zero errori.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 justify-center lg:justify-start pt-2">
              <button
                onClick={scrollToCheckout}
                className="w-full sm:w-auto px-7 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-[0_0_25px_rgba(99,102,241,0.35)] flex items-center justify-center gap-2 transition-all cursor-pointer text-sm"
              >
                <span>Ottieni FastBuyTicket</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <a
                href="/downloads/fastbuyticket-extension-latest.zip"
                download
                className="w-full sm:w-auto px-5 py-3.5 bg-[#1e293b] hover:bg-[#26354d] border border-[#334155] text-slate-200 font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
              >
                <Download className="w-4 h-4 text-[#38bdf8]" />
                <span>Scarica Pacchetto (.zip)</span>
              </a>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-[#94a3b8]">
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" /> Setup in 60 secondi
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" /> Dati protetti al 100% in locale
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" /> Garanzia No-Cure No-Pay
              </span>
            </div>
          </div>

          {/* INTERACTIVE POPUP SIMULATOR (Identical to Extension UI) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[420px] bg-[#0f172a] rounded-2xl border border-indigo-500/30 p-4 shadow-[0_0_30px_rgba(99,102,241,0.2)] text-left font-sans relative overflow-hidden">
              <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-indigo-500 via-[#38bdf8] to-emerald-400"></div>

              {/* Popup Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#334155] pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl">⚡</span>
                  <div>
                    <h4 className="font-bold text-sm text-white leading-tight">FastBuyTicket</h4>
                    <p className="text-[10px] text-[#94a3b8]">Personal Checkout Assistant</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  ARMED / PRONTO
                </span>
              </div>

              {/* Popup Circuit Pills */}
              <div className="flex gap-1 overflow-x-auto py-2 border-b border-[#334155]/60 text-[10px]">
                {["mock", "ticketone", "ticketmaster", "vivaticket"].map((c) => (
                  <button
                    key={c}
                    onClick={() => setDemoSelectedCircuit(c)}
                    className={`px-2 py-0.5 rounded uppercase font-bold tracking-wider transition-colors ${
                      demoSelectedCircuit === c
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-[#1e293b] text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {/* Stepper Navigation */}
              <div className="grid grid-cols-4 gap-1 py-3 text-center text-[10px] font-semibold border-b border-[#334155]/60">
                <button
                  onClick={() => setDemoStep(1)}
                  className={`flex flex-col items-center gap-1 ${
                    demoStep === 1 ? "text-indigo-400" : "text-slate-500"
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${
                    demoStep >= 1 ? "bg-indigo-600 text-white" : "bg-slate-800"
                  }`}>1</div>
                  <span>Pre-Auth</span>
                </button>

                <button
                  onClick={() => setDemoStep(2)}
                  className={`flex flex-col items-center gap-1 ${
                    demoStep === 2 ? "text-[#38bdf8]" : "text-slate-500"
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${
                    demoStep >= 2 ? "bg-[#38bdf8] text-slate-950 font-bold" : "bg-slate-800"
                  }`}>2</div>
                  <span>Radar</span>
                </button>

                <button
                  onClick={() => setDemoStep(3)}
                  className={`flex flex-col items-center gap-1 ${
                    demoStep === 3 ? "text-emerald-400" : "text-slate-500"
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${
                    demoStep >= 3 ? "bg-emerald-500 text-slate-950 font-bold" : "bg-slate-800"
                  }`}>3</div>
                  <span>Carrello</span>
                </button>

                <button
                  onClick={() => setDemoStep(4)}
                  className={`flex flex-col items-center gap-1 ${
                    demoStep === 4 ? "text-white" : "text-slate-500"
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${
                    demoStep >= 4 ? "bg-white text-slate-950 font-bold" : "bg-slate-800"
                  }`}>4</div>
                  <span>Esito</span>
                </button>
              </div>

              {/* Monitor Card Live View */}
              <div className="bg-[#1e293b] rounded-xl p-3 my-3 border border-[#334155] space-y-2 text-xs">
                <div className="flex items-center justify-between text-[11px] pb-1.5 border-b border-[#334155]/50">
                  <span className="text-slate-400 font-medium">Stato Monitoraggio Live</span>
                  <span className="text-emerald-400 font-mono font-bold">Stripe Pre-Auth Safe</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Target Drop:</span>
                  <span className="text-white font-bold font-mono">24 Ottobre 2026 - 10:00:00</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Stato Operativo:</span>
                  <span className="text-[#38bdf8] font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#38bdf8] animate-ping"></span>
                    Radar attivo al millisecondo
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Autofill Carrello:</span>
                  <span className="text-emerald-400 font-semibold">Pronto (Posti migliori & Bypass)</span>
                </div>
              </div>

              {/* Simulated Extension Action Button */}
              <button
                type="button"
                onClick={() => setDemoStatus(demoStatus === "armed" ? "radar" : "armed")}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2 shadow transition-all cursor-pointer"
              >
                <span>⚡</span>
                <span>{demoStatus === "armed" ? "Assistente Armato & Sincronizzato" : "Avvia Monitoraggio Radar"}</span>
              </button>

              <div className="pt-2 text-center text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <span>Popup visuale dell&apos;estensione Chrome in esecuzione</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. I 3 BENEFICI CHIAVE (Feature Grid) */}
        <section className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
              Perché FastBuyTicket
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Progettato per superare i drop più contesi al mondo.
            </h2>
            <p className="text-sm text-[#94a3b8]">
              Non rischiare di finire a mani vuote sui concerti o gli eventi sportivi più attesi.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Beneficio 1 */}
            <div className="bg-[#1e293b] border border-[#334155] hover:border-indigo-500/50 rounded-2xl p-6 transition-all duration-300 hover:shadow-[0_0_20px_rgba(99,102,241,0.25)] flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Zap className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">1. Velocità al Millisecondo</h3>
                <p className="text-sm text-[#94a3b8] leading-relaxed">
                  Compilazione istantanea dei form non appena apre la vendita ufficiale. Il motore intercetta il drop al secondo esatto, anticipando i normali click manuali.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#334155]/60 flex items-center gap-1.5 text-xs text-[#38bdf8] font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Zero ritardo nell&apos;accesso al carrello</span>
              </div>
            </div>

            {/* Beneficio 2 */}
            <div className="bg-[#1e293b] border border-[#334155] hover:border-[#38bdf8]/50 rounded-2xl p-6 transition-all duration-300 hover:shadow-[0_0_20px_rgba(56,189,248,0.25)] flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#38bdf8]/10 border border-[#38bdf8]/30 flex items-center justify-center text-[#38bdf8]">
                  <Flame className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">2. Zero Errori al Checkout</h3>
                <p className="text-sm text-[#94a3b8] leading-relaxed">
                  Selezione automatica di settore e quantità per non perdere il posto in coda. I filtri intelligenti bypassano captcha di passaggio e completano il flusso senza blocchi.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#334155]/60 flex items-center gap-1.5 text-xs text-[#38bdf8] font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Controllo immediato disponibilità</span>
              </div>
            </div>

            {/* Beneficio 3 */}
            <div className="bg-[#1e293b] border border-[#334155] hover:border-emerald-500/50 rounded-2xl p-6 transition-all duration-300 hover:shadow-[0_0_20px_rgba(16,185,129,0.25)] flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">3. Privacy & Sicurezza</h3>
                <p className="text-sm text-[#94a3b8] leading-relaxed">
                  Nessun server intermedio. Le credenziali e i dati di pagamento restano memorizzati esclusivamente nel tuo browser in locale, garantendo riservatezza totale.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#334155]/60 flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Architettura 100% Client-Side</span>
              </div>
            </div>
          </div>
        </section>

        {/* 5. WORKFLOW STEPPER SECTION */}
        <section className="bg-[#182234] border border-[#334155] rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h3 className="text-xl sm:text-2xl font-black text-white">
              Come funziona in 4 passaggi
            </h3>
            <p className="text-xs sm:text-sm text-[#94a3b8]">
              Lo stesso flusso standardizzato presente all&apos;interno del popup dell&apos;estensione.
            </p>
          </div>

          <div className="grid sm:grid-cols-4 gap-4 pt-4">
            <div className="bg-[#1e293b] border border-[#334155] rounded-2xl p-4 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-sm">
                1
              </div>
              <h4 className="font-bold text-white text-sm">Pre-Auth Sicura</h4>
              <p className="text-xs text-[#94a3b8]">
                Imposti il plafond massimo autorizzato tramite garanzia Stripe Hold.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-2xl p-4 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#38bdf8] text-slate-950 font-bold flex items-center justify-center text-sm">
                2
              </div>
              <h4 className="font-bold text-white text-sm">Radar Drop</h4>
              <p className="text-xs text-[#94a3b8]">
                L&apos;estensione monitora la pagina dell&apos;evento al millisecondo prima dell&apos;apertura.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-2xl p-4 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 text-slate-950 font-bold flex items-center justify-center text-sm">
                3
              </div>
              <h4 className="font-bold text-white text-sm">Blocco Carrello</h4>
              <p className="text-xs text-[#94a3b8]">
                Seleziona i posti migliori e compila i tuoi campi anagrafici istantaneamente.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-2xl p-4 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-950 font-bold flex items-center justify-center text-sm">
                4
              </div>
              <h4 className="font-bold text-white text-sm">Esito & Biglietto</h4>
              <p className="text-xs text-[#94a3b8]">
                Conferma automatica dell&apos;ordine e biglietti recapitati direttamente nella tua casella.
              </p>
            </div>
          </div>
        </section>

        {/* 6. OFFERTA A PIANO UNICO (Single Offer Box - Glassmorphic Card) */}
        <section id="checkout-section" className="scroll-mt-24 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/40 text-indigo-400 text-xs font-bold">
              <span>{product.badge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Tutto incluso, zero complicazioni.
            </h2>
            <p className="text-sm text-[#94a3b8]">
              Un unico accesso a vita per tutte le piattaforme supportate, aggiornamenti continui e nessun canone ricorrente.
            </p>
          </div>

          {/* MAIN GLASSMORPHISM CARD */}
          <div className="max-w-2xl mx-auto bg-[#1e293b] border-2 border-indigo-500/50 rounded-3xl p-6 sm:p-10 shadow-[0_0_35px_rgba(99,102,241,0.25)] relative overflow-hidden backdrop-blur-xl">
            <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[11px] font-bold px-4 py-1 rounded-bl-xl uppercase tracking-wider">
              {product.badge}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 pb-6 border-b border-[#334155]">
              <div>
                <h3 className="text-2xl font-black text-white">{product.name}</h3>
                <p className="text-xs text-[#94a3b8] mt-1">{product.description}</p>
              </div>
              <div className="text-right sm:shrink-0">
                <div className="text-4xl font-black text-white">
                  €{(product.priceCents / 100).toFixed(2)}
                </div>
                <span className="text-[11px] text-[#38bdf8] font-semibold">
                  Licenza Illimitata • Nessun abbonamento
                </span>
              </div>
            </div>

            {/* Inclusi nell'Offerta */}
            <div className="py-6 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Tutto ciò che include la licenza:
              </h4>
              <ul className="grid sm:grid-cols-2 gap-3 text-xs text-slate-200">
                {product.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* TRUST MINI CALLOUT */}
            <div className="bg-[#0f172a]/70 rounded-xl p-3.5 border border-[#334155]/80 flex items-center gap-3 text-xs text-slate-300">
              <span className="text-xl shrink-0">🛡️</span>
              <p>
                <strong>Garanzia di Rimborso Totale:</strong> Prova l&apos;estensione. Se per qualsiasi motivo non rispecchia le tue aspettative, ricevi rimborso immediato al 100%.
              </p>
            </div>

            {/* DIRECT CHECKOUT FORM OR COMPLETED STATE */}
            {!completedOrder ? (
              <div className="mt-8 pt-6 border-t border-[#334155] space-y-5">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-indigo-400" />
                  <span>Dati per l&apos;attivazione e rilascio licenza</span>
                </h4>

                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/50 text-red-200 text-xs">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={executeCheckout} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Nome e Cognome *
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Mario Rossi"
                        className="w-full bg-[#0f172a] border border-[#334155] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Email per consegna licenza *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="mario.rossi@example.com"
                        className="w-full bg-[#0f172a] border border-[#334155] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">
                      Metodo di Pagamento Diretto
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("card")}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          paymentMethod === "card"
                            ? "bg-indigo-600/20 border-indigo-500 text-white font-bold"
                            : "bg-[#0f172a] border-[#334155] text-slate-400 hover:text-white"
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Carta (Stripe)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("apple_pay")}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          paymentMethod === "apple_pay"
                            ? "bg-indigo-600/20 border-indigo-500 text-white font-bold"
                            : "bg-[#0f172a] border-[#334155] text-slate-400 hover:text-white"
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5 text-[#38bdf8]" />
                        <span>Apple Pay</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("google_pay")}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          paymentMethod === "google_pay"
                            ? "bg-indigo-600/20 border-indigo-500 text-white font-bold"
                            : "bg-[#0f172a] border-[#334155] text-slate-400 hover:text-white"
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        <span>Google Pay</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={paymentProcessing}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.35)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 text-sm"
                    >
                      {paymentProcessing ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Generazione licenza in corso...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          <span>Attiva FastBuyTicket Ora (€{(product.priceCents / 100).toFixed(2)})</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>

                <div className="text-center text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Crittografia SSL 256-bit • Stripe Shield Protected • Consegna immediata</span>
                </div>
              </div>
            ) : (
              /* SUCCESS STATE CON CHIAVE LICENZA & DOWNLOAD DIRETTO */
              <div className="mt-8 pt-6 border-t border-[#334155] space-y-6">
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 text-center space-y-2">
                  <div className="w-10 h-10 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h4 className="text-lg font-bold text-white">Licenza Attivata con Successo!</h4>
                  <p className="text-xs text-slate-300">
                    Grazie {completedOrder.buyerName}. La tua chiave licenza a vita è pronta per essere inserita nell&apos;estensione.
                  </p>
                </div>

                {/* License Key Box */}
                <div className="bg-[#0f172a] border border-indigo-500/40 rounded-xl p-4 space-y-2">
                  <span className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider block">
                    La tua Chiave Licenza FastBuyTicket
                  </span>
                  <div className="flex items-center justify-between gap-2 bg-[#182234] border border-[#334155] rounded-lg px-3 py-2">
                    <span className="font-mono text-sm font-bold text-white tracking-widest">
                      {completedOrder.licenseKey}
                    </span>
                    <button
                      onClick={() => handleCopyLicenseKey(completedOrder.licenseKey)}
                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey ? "Copiata!" : "Copia"}</span>
                    </button>
                  </div>
                </div>

                {/* QR Code and Download Link */}
                <div className="grid sm:grid-cols-2 gap-4 items-center bg-[#0f172a] border border-[#334155] rounded-xl p-4">
                  <div className="flex flex-col items-center text-center p-2 bg-white rounded-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={completedOrder.qrPayload}
                      alt="License QR"
                      className="w-36 h-36 object-contain"
                    />
                    <span className="text-[10px] text-slate-800 font-mono font-bold mt-1">
                      Scansiona per attivazione rapida
                    </span>
                  </div>

                  <div className="space-y-3">
                    <h5 className="font-bold text-white text-xs">Installa subito l&apos;estensione:</h5>
                    <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside">
                      <li>Scarica il file .zip dell&apos;estensione</li>
                      <li>Apri <span className="font-mono text-indigo-300">chrome://extensions</span></li>
                      <li>Attiva &ldquo;Modalità sviluppatore&rdquo;</li>
                      <li>Carica la cartella e incolla la tua chiave</li>
                    </ol>

                    <a
                      href={completedOrder.downloadUrl}
                      download
                      className="inline-flex w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs items-center justify-center gap-2 transition-colors cursor-pointer shadow"
                    >
                      <Download className="w-4 h-4" />
                      <span>Scarica Estensione (.zip)</span>
                    </a>
                  </div>
                </div>

                <div className="text-center pt-2">
                  <button
                    onClick={() => setCompletedOrder(null)}
                    className="text-xs text-slate-400 hover:text-white underline transition-colors cursor-pointer"
                  >
                    Effettua un&apos;altra attivazione
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 7. FAQ & SPECIFICHE TECNICHE */}
        <section className="max-w-3xl mx-auto space-y-6 pt-10 border-t border-[#334155]/60">
          <div className="text-center space-y-2">
            <h3 className="text-xl font-bold text-white">Domande Frequenti</h3>
            <p className="text-xs text-[#94a3b8]">Tutto quello che c&apos;è da sapere su compatibilità e sicurezza</p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-4 space-y-1.5">
              <h4 className="font-bold text-white text-sm">Quali circuiti di biglietteria sono supportati?</h4>
              <p className="text-[#94a3b8] leading-relaxed">
                FastBuyTicket supporta nativamente TicketOne, Ticketmaster, Vivaticket e Ciaotickets, oltre alla modalità Mock Sandbox integrata per testare le impostazioni a costo zero prima del drop reale.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-4 space-y-1.5">
              <h4 className="font-bold text-white text-sm">Come funziona la garanzia No-Cure, No-Pay?</h4>
              <p className="text-[#94a3b8] leading-relaxed">
                Durante la fase di drop viene effettuata una semplice pre-autorizzazione di plafond (Stripe Hold). Se per qualsiasi motivo i biglietti finiscono o non vengono agganciati, la pre-autorizzazione decade all&apos;istante senza alcun addebito sul conto.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-4 space-y-1.5">
              <h4 className="font-bold text-white text-sm">L&apos;estensione rispetta la privacy dei miei dati?</h4>
              <p className="text-[#94a3b8] leading-relaxed">
                Sì, al 100%. L&apos;estensione opera interamente sul browser del cliente. Nessuna informazione anagrafica o di pagamento viene mai inviata a server esterni terzi.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="border-t border-[#334155]/80 bg-[#0f172a] py-8 text-xs text-[#94a3b8] mt-20">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="text-base">⚡</span>
            <span className="font-black text-white text-sm">FastBuyTicket</span>
            <span className="text-[10px] text-slate-500 font-mono">v1.2.0 • Chrome Manifest V3</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <span>Privacy Policy</span>
            <span>•</span>
            <span>Termini di Servizio</span>
            <span>•</span>
            <span>Supporto 24/7</span>
          </div>

          <div className="text-[11px] text-slate-500">
            © {new Date().getFullYear()} FastBuyTicket. Tutti i diritti riservati.
          </div>
        </div>
      </footer>
    </div>
  );
}