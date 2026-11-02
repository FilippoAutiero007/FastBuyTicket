'use client';

import React, { useState, useEffect } from "react";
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
  Globe,
  Radio,
  AlertCircle,
  CheckCircle,
  Calendar,
  MessageSquare,
  Copy,
  Check,
  Clock,
  ArrowRight,
} from "lucide-react";
import {
  ConciergeDropBooking,
  detectCircuitFromUrl,
  SupportedCircuit,
} from "@/types/ticket";

const CIRCUIT_CONFIG: Record<
  SupportedCircuit,
  { label: string; badgeBg: string; badgeText: string; badgeBorder: string; dot: string }
> = {
  ticketone: {
    label: "TicketOne (Ufficiale)",
    badgeBg: "bg-amber-500/15",
    badgeText: "text-amber-300",
    badgeBorder: "border-amber-500/40",
    dot: "bg-amber-400",
  },
  ticketmaster: {
    label: "Ticketmaster IT",
    badgeBg: "bg-sky-500/15",
    badgeText: "text-sky-300",
    badgeBorder: "border-sky-500/40",
    dot: "bg-sky-400",
  },
  vivaticket: {
    label: "Vivaticket Circuit",
    badgeBg: "bg-violet-500/15",
    badgeText: "text-violet-300",
    badgeBorder: "border-violet-500/40",
    dot: "bg-violet-400",
  },
  ciaotickets: {
    label: "Ciaotickets",
    badgeBg: "bg-orange-500/15",
    badgeText: "text-orange-300",
    badgeBorder: "border-orange-500/40",
    dot: "bg-orange-400",
  },
  sandbox: {
    label: "Mock Sandbox Drop",
    badgeBg: "bg-emerald-500/15",
    badgeText: "text-emerald-300",
    badgeBorder: "border-emerald-500/40",
    dot: "bg-emerald-400",
  },
};

export default function Home() {
  // Mode Switcher: "concierge" (Mobile-first, zero install) or "extension" (Desktop PC)
  const [activeMode, setActiveMode] = useState<"concierge" | "extension">("concierge");

  // Funnel Form State
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [eventUrl, setEventUrl] = useState("");
  const [sectorPreference, setSectorPreference] = useState<
    "qualsiasi" | "parterre" | "tribuna_numerata" | "primo_anello"
  >("qualsiasi");
  const [quantity, setQuantity] = useState(2);
  const [maxPricePerTicketEur, setMaxPricePerTicketEur] = useState(85);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<"card" | "apple_pay" | "google_pay">("card");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Confirmed Concierge Drop
  const [confirmedBooking, setConfirmedBooking] = useState<ConciergeDropBooking | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Circuit Auto-Detection
  const detectedCircuit: SupportedCircuit | null = eventUrl ? detectCircuitFromUrl(eventUrl) : null;

  // Radar Ping Simulation for Confirmed Drop
  const [radarPings, setRadarPings] = useState<number>(142);
  useEffect(() => {
    if (!confirmedBooking) return;
    const interval = setInterval(() => {
      setRadarPings((prev) => prev + 1);
    }, 1200);
    return () => clearInterval(interval);
  }, [confirmedBooking]);

  // State Persistence across accidental refresh / navigation
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("fbt_draft_booking");
      if (saved) {
        const data = JSON.parse(saved);
        if (data.eventUrl && !eventUrl) setEventUrl(data.eventUrl);
        if (data.sectorPreference) setSectorPreference(data.sectorPreference);
        if (data.quantity) setQuantity(data.quantity);
        if (data.maxPricePerTicketEur) setMaxPricePerTicketEur(data.maxPricePerTicketEur);
        if (data.fullName && !fullName) setFullName(data.fullName);
        if (data.email && !email) setEmail(data.email);
        if (data.phone && !phone) setPhone(data.phone);
        if (data.paymentMethod) setPaymentMethod(data.paymentMethod);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        "fbt_draft_booking",
        JSON.stringify({
          eventUrl,
          sectorPreference,
          quantity,
          maxPricePerTicketEur,
          fullName,
          email,
          phone,
          paymentMethod,
        })
      );
    } catch {
      // ignore
    }
  }, [eventUrl, sectorPreference, quantity, maxPricePerTicketEur, fullName, email, phone, paymentMethod]);

  const handleCopyTracking = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const downloadCalendarReminder = (booking: ConciergeDropBooking) => {
    const title = `FastBuyTicket Drop: ${booking.eventTitle || "Biglietti Concerto"}`;
    const desc = `Monitoraggio drop attivo per ${booking.quantity}x biglietti su ${booking.circuit.toUpperCase()}. Tracking: ${booking.trackingCode}. Garanzia No-Cure No-Pay (0€ oggi).`;
    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//FastBuyTicket//Drop Assistant//IT",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `SUMMARY:${title}`,
      `DESCRIPTION:${desc}`,
      "STATUS:CONFIRMED",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fastbuyticket-drop-${booking.trackingCode}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const setPresetUrl = (circuit: SupportedCircuit) => {
    if (circuit === "ticketone") {
      setEventUrl("https://www.ticketone.it/event/coldplay-music-of-the-spheres-2026-stadio-olimpico-19283746/");
    } else if (circuit === "ticketmaster") {
      setEventUrl("https://www.ticketmaster.it/event/oasis-live-26-tour-san-siro-milano-tickets/837261");
    } else if (circuit === "vivaticket") {
      setEventUrl("https://www.vivaticket.com/it/ticket/concerto-straordinario-teatro-alla-scala/234912");
    } else {
      setEventUrl("https://fastbuyticket.vercel.app/mock-sandbox-drop-event-2026");
    }
    setErrorMsg(null);
  };

  const scrollToFunnel = () => {
    const el = document.getElementById("funnel-section");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleNextStep = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    if (currentStep === 1) {
      if (!eventUrl.trim()) {
        setErrorMsg("Incolla il link dell'evento (TicketOne, Ticketmaster, Vivaticket o Sandbox).");
        return;
      }
      try {
        const parsed = new URL(/^https?:\/\//i.test(eventUrl) ? eventUrl : `https://${eventUrl}`);
        if (!parsed.hostname.includes(".")) {
          throw new Error("Hostname non valido");
        }
      } catch {
        setErrorMsg("L'indirizzo URL inserito non è valido. Verifica di aver copiato il link per intero.");
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (!fullName.trim() || fullName.trim().length < 3) {
        setErrorMsg("Inserisci il tuo nome e cognome completo.");
        return;
      }
      if (!email.trim() || !email.includes("@") || !email.includes(".")) {
        setErrorMsg("Inserisci un'email valida per la conferma d'ordine.");
        return;
      }
      if (!phone.trim() || phone.replace(/\D/g, "").length < 8) {
        setErrorMsg("Inserisci un numero di cellulare per ricevere l'avviso WhatsApp/SMS al drop.");
        return;
      }
      setCurrentStep(3);
    }
  };

  const handleCompleteConciergeHold = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventUrl,
          circuit: detectedCircuit || "auto",
          sectorPreference,
          quantity,
          maxPricePerTicketEur,
          buyer: { fullName, email, phone },
          paymentMethod,
        }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        throw new Error(resData.error || "Impossibile registrare la prenotazione.");
      }

      setConfirmedBooking(resData.data.booking);
      scrollToFunnel();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "Errore di connessione. Riprova.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-[#f8fafc] flex flex-col selection:bg-indigo-500/40 selection:text-white pb-20 sm:pb-0">
      {/* 1. TOP HEADER & SYSTEM STATUS */}
      <header className="border-b border-[#334155]/80 bg-[#0f172a]/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center shadow-[0_0_16px_rgba(99,102,241,0.35)]">
              <span className="text-lg">⚡</span>
            </div>
            <div>
              <h1 className="font-black text-lg tracking-tight leading-none text-white">
                FastBuy<span className="text-[#38bdf8]">Ticket</span>
              </h1>
              <p className="text-[11px] text-[#94a3b8] font-medium tracking-wide">
                Drop Assistant &amp; Web Concierge
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="hidden sm:inline">RADAR CLOUD ATTIVO</span>
              <span className="sm:hidden">LIVE</span>
            </div>
            <button
              onClick={scrollToFunnel}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              Blocca Drop (0€)
            </button>
          </div>
        </div>
      </header>

      {/* 2. VALUE PROPOSITION & TRUST BANNER (100% SUCCESS-FEE) */}
      <div className="bg-[#182234] border-b border-[#334155]/80 py-2.5 px-4 text-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-center gap-2 text-center text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-white">Garanzia No-Cure No-Pay:</strong>{" "}
            0,00€ addebitati oggi. Nessun abbonamento: paghi la nostra commissione solo e soltanto se il tuo biglietto viene acquistato con successo.
          </span>
        </div>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-16">
        {/* 3. HERO SECTION */}
        <section className="text-center max-w-3xl mx-auto space-y-6 pt-2">
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-bold px-3 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>⚡ Novità: Ora attivo da qualsiasi smartphone senza installare app</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.15]">
            I tuoi biglietti per i concerti sold-out. <br />
            <span className="bg-gradient-to-r from-indigo-400 via-[#38bdf8] to-emerald-400 bg-clip-text text-transparent">
              Al primo secondo, senza stress.
            </span>
          </h2>

          <p className="text-base sm:text-lg text-[#94a3b8] max-w-2xl mx-auto leading-relaxed">
            FastBuyTicket monitora e acquista i biglietti per te nell&apos;istante esatto del drop. Da smartphone via <strong>Web Concierge</strong> o da PC con l&apos;estensione Chrome.
          </p>

          {/* DUAL PLATFORM SWITCHER TABS */}
          <div className="pt-2 flex justify-center">
            <div className="bg-[#1e293b] p-1.5 rounded-2xl border border-[#334155] inline-flex items-center gap-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => setActiveMode("concierge")}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeMode === "concierge"
                    ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(99,102,241,0.4)]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Smartphone className="w-4 h-4 text-[#38bdf8]" />
                <span>📱 Web Concierge (Senza Estensione)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMode("extension")}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeMode === "extension"
                    ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(99,102,241,0.4)]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>💻 Estensione Desktop (PC Chrome)</span>
              </button>
            </div>
          </div>
        </section>

        {/* 4. MAIN INTERACTIVE FUNNEL / RADAR SECTION */}
        <section id="funnel-section" className="scroll-mt-20">
          {activeMode === "concierge" ? (
            /* CONCIERGE FUNNEL (MOBILE-FIRST) */
            <div className="max-w-2xl mx-auto bg-[#1e293b] border-2 border-indigo-500/50 rounded-3xl p-5 sm:p-8 shadow-[0_0_35px_rgba(99,102,241,0.25)] relative overflow-hidden backdrop-blur-xl">
              <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider flex items-center gap-1 shadow-sm">
                <ShieldCheck className="w-3 h-3" />
                <span>0€ Anticipati • No-Cure No-Pay</span>
              </div>

              {!confirmedBooking ? (
                <div>
                  {/* Stepper Progress Bar con Micro-Feedback & Stima Temporale */}
                  <div className="pb-5 border-b border-[#334155] mb-6">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <span>Configurazione Drop</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 text-[10px] font-medium">
                        <Clock className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span>Tempo stimato: ~30 sec</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2">
                      {/* Step 1 Indicator */}
                      <button
                        type="button"
                        onClick={() => currentStep > 1 && setCurrentStep(1)}
                        className={`text-left p-2 rounded-xl transition-all ${
                          currentStep === 1
                            ? "bg-indigo-600/20 border border-indigo-500/60"
                            : currentStep > 1
                            ? "bg-slate-800/60 border border-slate-700/60 cursor-pointer hover:border-slate-600"
                            : "bg-slate-900/40 border border-transparent opacity-60"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              currentStep >= 1 ? "bg-indigo-600 text-white" : "bg-slate-700 text-slate-400"
                            }`}
                          >
                            1
                          </span>
                          <span className={`text-[11px] font-bold truncate ${currentStep === 1 ? "text-white" : "text-slate-400"}`}>
                            Evento
                          </span>
                        </div>
                      </button>

                      {/* Step 2 Indicator */}
                      <button
                        type="button"
                        onClick={() => currentStep > 2 && setCurrentStep(2)}
                        className={`text-left p-2 rounded-xl transition-all ${
                          currentStep === 2
                            ? "bg-indigo-600/20 border border-indigo-500/60"
                            : currentStep > 2
                            ? "bg-slate-800/60 border border-slate-700/60 cursor-pointer hover:border-slate-600"
                            : "bg-slate-900/40 border border-transparent opacity-60"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              currentStep >= 2 ? "bg-indigo-600 text-white" : "bg-slate-700 text-slate-400"
                            }`}
                          >
                            2
                          </span>
                          <span className={`text-[11px] font-bold truncate ${currentStep === 2 ? "text-white" : "text-slate-400"}`}>
                            Contatti
                          </span>
                        </div>
                      </button>

                      {/* Step 3 Indicator */}
                      <div
                        className={`p-2 rounded-xl transition-all ${
                          currentStep === 3
                            ? "bg-emerald-500/20 border border-emerald-500/60"
                            : "bg-slate-900/40 border border-transparent opacity-60"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              currentStep === 3 ? "bg-emerald-500 text-slate-950" : "bg-slate-700 text-slate-400"
                            }`}
                          >
                            3
                          </span>
                          <span className={`text-[11px] font-bold truncate ${currentStep === 3 ? "text-white" : "text-slate-400"}`}>
                            Pre-Auth (0€)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar Micro-Feedback */}
                    <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden mt-3">
                      <div
                        className="bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 h-full transition-all duration-300 rounded-full"
                        style={{
                          width: currentStep === 1 ? "33.3%" : currentStep === 2 ? "66.6%" : "100%",
                        }}
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/50 text-red-200 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* STEP 1: EVENT LINK & PREFERENCES */}
                  {currentStep === 1 && (
                    <form onSubmit={handleNextStep} className="space-y-5">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-slate-200">
                            Incolla il link dell&apos;evento *
                          </label>
                          {detectedCircuit && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider border ${
                                CIRCUIT_CONFIG[detectedCircuit].badgeBg
                              } ${CIRCUIT_CONFIG[detectedCircuit].badgeText} ${
                                CIRCUIT_CONFIG[detectedCircuit].badgeBorder
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${CIRCUIT_CONFIG[detectedCircuit].dot} animate-ping`}
                              />
                              <span>{CIRCUIT_CONFIG[detectedCircuit].label}</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#94a3b8] mb-2">
                          Supporto per TicketOne, Ticketmaster, Vivaticket e Sandbox. Ci agganciamo alla coda per te.
                        </p>

                        <div className="relative">
                          <input
                            type="url"
                            required
                            value={eventUrl}
                            onChange={(e) => {
                              setEventUrl(e.target.value);
                              if (errorMsg) setErrorMsg(null);
                            }}
                            placeholder="https://www.ticketone.it/event/concerto-..."
                            className="w-full bg-[#0f172a] border border-[#334155] rounded-xl px-4 py-3.5 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                          />
                        </div>

                        {/* Quick Circuit Chips */}
                        <div className="mt-3">
                          <span className="text-[10px] text-slate-400 block mb-1.5 font-medium">
                            Oppure testa subito con un evento di esempio:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPresetUrl("ticketone")}
                              className="px-2.5 py-1 rounded-lg bg-[#0f172a] border border-amber-500/30 hover:border-amber-500 text-amber-300 text-[10px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <span>🎟️ Coldplay (TicketOne)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPresetUrl("ticketmaster")}
                              className="px-2.5 py-1 rounded-lg bg-[#0f172a] border border-sky-500/30 hover:border-sky-500 text-sky-300 text-[10px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <span>🎫 Oasis (Ticketmaster)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPresetUrl("vivaticket")}
                              className="px-2.5 py-1 rounded-lg bg-[#0f172a] border border-violet-500/30 hover:border-violet-500 text-violet-300 text-[10px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <span>🎭 Scala (Vivaticket)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPresetUrl("sandbox")}
                              className="px-2.5 py-1 rounded-lg bg-[#0f172a] border border-emerald-500/30 hover:border-emerald-500 text-emerald-300 text-[10px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <span>⚡ Mock Sandbox</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Preferenza Settore
                          </label>
                          <select
                            value={sectorPreference}
                            onChange={(e) =>
                              setSectorPreference(
                                e.target.value as "qualsiasi" | "parterre" | "tribuna_numerata" | "primo_anello"
                              )
                            }
                            className="w-full bg-[#0f172a] border border-[#334155] rounded-xl px-3 py-3 text-sm sm:text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                          >
                            <option value="qualsiasi">Qualsiasi posto disponibile (Massima priorità)</option>
                            <option value="parterre">Parterre / Prato</option>
                            <option value="tribuna_numerata">Tribuna Numerata</option>
                            <option value="primo_anello">1° Anello / Gold</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Numero di Biglietti ({quantity})
                          </label>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 6].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setQuantity(num)}
                                className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer min-h-[44px] flex items-center justify-center ${
                                  quantity === num
                                    ? "bg-indigo-600 border-indigo-500 text-white shadow-sm"
                                    : "bg-[#0f172a] border-[#334155] text-slate-400 hover:text-white"
                                }`}
                              >
                                {num}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                          <span>Budget massimo per singolo biglietto:</span>
                          <span className="text-[#38bdf8] font-mono font-bold">€{maxPricePerTicketEur},00</span>
                        </div>
                        <input
                          type="range"
                          min={30}
                          max={250}
                          step={5}
                          value={maxPricePerTicketEur}
                          onChange={(e) => setMaxPricePerTicketEur(Number(e.target.value))}
                          className="w-full accent-indigo-500 cursor-pointer h-2 bg-slate-700 rounded-lg"
                        />
                        <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                          <span>30€</span>
                          <span>100€</span>
                          <span>250€</span>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.35)] flex items-center justify-center gap-2 transition-all cursor-pointer text-xs min-h-[48px] active:scale-[0.99]"
                      >
                        <span>Continua: Step 2 Recapito Drop</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </form>
                  )}

                  {/* STEP 2: INSTANT CONTACT (WITH HTML AUTOCOMPLETE & ERGONOMICS) */}
                  {currentStep === 2 && (
                    <form onSubmit={handleNextStep} className="space-y-4">
                      <div>
                        <h4 className="text-sm font-bold text-white mb-1">
                          Dove ti avvisiamo non appena il biglietto è tuo?
                        </h4>
                        <p className="text-xs text-[#94a3b8]">
                          Inviamo un alert in tempo reale prima dell&apos;apertura vendite e la ricevuta di conferma istantanea.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Nome e Cognome Completo *
                        </label>
                        <input
                          type="text"
                          required
                          name="fullName"
                          autoComplete="name"
                          autoCapitalize="words"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Mario Rossi"
                          className="w-full bg-[#0f172a] border border-[#334155] rounded-xl px-3.5 py-3 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 min-h-[44px]"
                        />
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Email (per i biglietti ufficiali) *
                          </label>
                          <input
                            type="email"
                            required
                            name="email"
                            autoComplete="email"
                            inputMode="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="mario.rossi@gmail.com"
                            className="w-full bg-[#0f172a] border border-[#334155] rounded-xl px-3.5 py-3 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 min-h-[44px]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Cellulare / WhatsApp (SMS drop) *
                          </label>
                          <input
                            type="tel"
                            required
                            name="phone"
                            autoComplete="tel"
                            inputMode="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+39 340 1234567"
                            className="w-full bg-[#0f172a] border border-[#334155] rounded-xl px-3.5 py-3 text-sm sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 min-h-[44px]"
                          />
                        </div>
                      </div>

                      <div className="pt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setCurrentStep(1)}
                          className="px-4 py-3 bg-[#0f172a] border border-[#334155] text-slate-400 hover:text-white rounded-xl text-xs font-semibold cursor-pointer min-h-[48px]"
                        >
                          Indietro
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.35)] flex items-center justify-center gap-2 transition-all cursor-pointer text-xs min-h-[48px] active:scale-[0.99]"
                        >
                          <span>Procedi: Verifica Garanzia (0,00€)</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </form>
                  )}

                  {/* STEP 3: PRE-AUTH & TRUST SUMMARY CARD */}
                  {currentStep === 3 && (
                    <form onSubmit={handleCompleteConciergeHold} className="space-y-5">
                      <div>
                        <h4 className="text-sm font-bold text-white mb-1">
                          Pre-autorizzazione di garanzia (0,00€ addebitati oggi)
                        </h4>
                        <p className="text-xs text-[#94a3b8]">
                          Nessun importo viene prelevato fino all&apos;avvenuto acquisto. Se l&apos;evento risulta sold-out, decade automaticamente a costo zero.
                        </p>
                      </div>

                      {/* Payment Method Selector */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-2">
                          Seleziona metodo per Stripe SetupIntent:
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => setPaymentMethod("card")}
                            className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer min-h-[46px] ${
                              paymentMethod === "card"
                                ? "bg-indigo-600/20 border-indigo-500 text-white font-bold ring-1 ring-indigo-500"
                                : "bg-[#0f172a] border-[#334155] text-slate-400 hover:text-white"
                            }`}
                          >
                            <CreditCard className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span>Carta</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPaymentMethod("apple_pay")}
                            className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer min-h-[46px] ${
                              paymentMethod === "apple_pay"
                                ? "bg-indigo-600/20 border-indigo-500 text-white font-bold ring-1 ring-indigo-500"
                                : "bg-[#0f172a] border-[#334155] text-slate-400 hover:text-white"
                            }`}
                          >
                            <Smartphone className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                            <span>Apple Pay</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPaymentMethod("google_pay")}
                            className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer min-h-[46px] ${
                              paymentMethod === "google_pay"
                                ? "bg-indigo-600/20 border-indigo-500 text-white font-bold ring-1 ring-indigo-500"
                                : "bg-[#0f172a] border-[#334155] text-slate-400 hover:text-white"
                            }`}
                          >
                            <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>Google Pay</span>
                          </button>
                        </div>
                      </div>

                      {/* BREAKDOWN DI FIDUCIA (TRUST SUMMARY CARD) */}
                      <div className="bg-[#0f172a] border-2 border-emerald-500/40 rounded-2xl p-4 space-y-3 text-xs shadow-inner">
                        <div className="flex items-center justify-between pb-2 border-b border-[#334155]/80">
                          <span className="font-bold text-white text-sm">Addebito Immediato Oggi:</span>
                          <span className="font-mono font-black text-emerald-400 text-base bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/30">
                            € 0,00
                          </span>
                        </div>

                        <div className="space-y-1.5 text-slate-300 text-[11px]">
                          <div className="flex justify-between items-center">
                            <span className="text-slate-400">Biglietti configurati:</span>
                            <span className="font-semibold text-white">
                              {quantity}x ({sectorPreference}) • max €{maxPricePerTicketEur}/cad
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-400">Costo effettivo del biglietto:</span>
                            <span className="font-medium text-slate-200">Prezzo nominale del circuito (solo al drop)</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-400">Commissione Concierge FastBuyTicket:</span>
                            <span className="font-bold text-[#38bdf8]">12% solo a biglietto ottenuto (No-Cure No-Pay)</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#334155]/60 flex items-center gap-2 text-emerald-400 text-[11px] font-semibold">
                          <CheckCircle className="w-4 h-4 shrink-0" />
                          <span>Se il drop va sold-out: 0,00€ addebitati e sblocco immediato senza penali.</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setCurrentStep(2)}
                          className="px-4 py-3.5 bg-[#0f172a] border border-[#334155] text-slate-400 hover:text-white rounded-xl text-xs font-semibold cursor-pointer min-h-[48px]"
                        >
                          Indietro
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.35)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 text-xs min-h-[48px] active:scale-[0.99]"
                        >
                          {isSubmitting ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              <span>Connessione protetta con Stripe...</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-4 h-4" />
                              <span>🎯 Attiva il Drop a 0€ di anticipo</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="text-center text-[10px] text-slate-400 flex items-center justify-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Crittografia TLS 256-bit • Stripe SetupIntent conforme SCA 3D Secure</span>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                /* LIVE RADAR ACTIVE CONFIRMATION SCREEN CON AZIONI AD ALTO VALORE */
                <div className="space-y-6">
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 text-center space-y-2">
                    <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                      <CheckCircle className="w-7 h-7" />
                    </div>
                    <h3 className="text-lg font-bold text-white">Assistente Drop Armato con Successo!</h3>
                    <p className="text-xs text-slate-300 max-w-md mx-auto">
                      Ottimo lavoro, <strong>{confirmedBooking.buyer.fullName}</strong>. Il nostro worker cloud è sincronizzato e pronto a colpire la coda al millisecondo esatto.
                    </p>
                  </div>

                  {/* Booking Radar Card */}
                  <div className="bg-[#0f172a] border border-indigo-500/40 rounded-2xl p-4 sm:p-5 space-y-3.5 text-xs">
                    <div className="flex items-center justify-between pb-3 border-b border-[#334155]/60">
                      <span className="text-slate-400 font-semibold">Codice di Monitoraggio:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-indigo-400 font-bold bg-indigo-950/60 px-2.5 py-1 rounded-lg border border-indigo-500/30">
                          {confirmedBooking.trackingCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyTracking(confirmedBooking.trackingCode)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="Copia codice"
                        >
                          {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                      <div>
                        <span className="text-slate-500 block">Circuito Monitorato:</span>
                        <span className="text-white font-bold uppercase">{confirmedBooking.circuit}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Biglietti / Settore:</span>
                        <span className="text-white font-bold">
                          {confirmedBooking.quantity}x • {confirmedBooking.sectorPreference}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Plafond Massimale:</span>
                        <span className="text-white font-bold">€{confirmedBooking.maxBudgetEur},00</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Addebito Oggi:</span>
                        <span className="text-emerald-400 font-bold">€0,00 (Stripe Pre-Auth)</span>
                      </div>
                    </div>

                    {/* Radar Pulse Monitor */}
                    <div className="bg-[#182234] border border-[#334155] rounded-xl p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                        <span className="text-xs text-white font-semibold">Web Worker Cloud in Ascolto</span>
                      </div>
                      <div className="text-[11px] font-mono text-[#38bdf8]">
                        Ping: {radarPings} verifiche
                      </div>
                    </div>
                  </div>

                  {/* AZIONI RAPIDE POST-BOOKING */}
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => downloadCalendarReminder(confirmedBooking)}
                      className="p-3 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Calendar className="w-4 h-4 text-indigo-400" />
                      <span>Salva nel Calendario (.ics)</span>
                    </button>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `FastBuyTicket: Monitoraggio drop attivato per il concerto. Codice tracking: ${confirmedBooking.trackingCode}. Modello No-Cure No-Pay (0€ oggi)!`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 rounded-xl text-xs font-semibold text-emerald-300 flex items-center justify-center gap-2 transition-colors cursor-pointer text-center"
                    >
                      <MessageSquare className="w-4 h-4 text-emerald-400" />
                      <span>Avvisa su WhatsApp</span>
                    </a>
                  </div>

                  <div className="flex justify-between items-center text-xs pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedBooking(null);
                        setCurrentStep(1);
                      }}
                      className="text-slate-400 hover:text-white underline cursor-pointer"
                    >
                      Configura un altro concerto
                    </button>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-4 h-4" />
                      Annullabile a 0€ in qualsiasi momento
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* DESKTOP EXTENSION TAB */
            <div className="max-w-3xl mx-auto bg-[#1e293b] border border-[#334155] rounded-3xl p-6 sm:p-10 shadow-xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#334155]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                    <Globe className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Estensione Desktop FastBuyTicket</h3>
                    <p className="text-xs text-[#94a3b8]">Compatibile con Chrome, Brave, Edge e Opera su PC/Mac</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                  Manifest V3
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-6 items-center">
                <div className="space-y-4 text-xs">
                  <p className="text-slate-300 leading-relaxed">
                    Preferisci usare il tuo computer desktop? L&apos;estensione esegue il checkout locale al millisecondo, bypassando code virtuali con dati salvati esclusivamente nel tuo browser.
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-start gap-2 text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>Gratuita di base: 0€ di costo di download.</span>
                    </div>
                    <div className="flex items-start gap-2 text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>Compilazione instant autofill e selezione automatica dei posti migliori.</span>
                    </div>
                    <div className="flex items-start gap-2 text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>Garanzia 100% No-Cure No-Pay attiva anche su estensione.</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <a
                      href="/downloads/fastbuyticket-extension-latest.zip"
                      download
                      className="inline-flex py-3 px-5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs items-center gap-2 transition-colors shadow-[0_0_15px_rgba(99,102,241,0.3)]"
                    >
                      <Download className="w-4 h-4" />
                      <span>Scarica Estensione (.zip) Gratuita</span>
                    </a>
                  </div>
                </div>

                <div className="bg-[#0f172a] border border-[#334155] rounded-2xl p-4 text-xs space-y-2.5">
                  <h4 className="font-bold text-white text-xs">Come installarla in 3 semplici passi:</h4>
                  <ol className="text-slate-300 space-y-2 list-decimal list-inside text-[11px]">
                    <li>Scarica ed estrai il file zip sul tuo PC.</li>
                    <li>
                      Apri <span className="font-mono text-indigo-300 bg-slate-800 px-1 py-0.5 rounded">chrome://extensions</span> e attiva <strong>&ldquo;Modalità sviluppatore&rdquo;</strong> in alto a destra.
                    </li>
                    <li>
                      Clicca <strong>&ldquo;Carica estensione non pacchettizzata&rdquo;</strong> e seleziona la cartella estratta.
                    </li>
                  </ol>
                  <div className="mt-3 pt-3 border-t border-[#334155]/60 text-[10px] text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Nessun dato o password salvato su server esterni: sicurezza client-side garantita.</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 5. COME FUNZIONA IL MODELLO A SUCCESSO (0€ ANTICIPATI) */}
        <section className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
              Trasparenza Totale
            </span>
            <h3 className="text-2xl sm:text-3xl font-black text-white">
              Zero canoni, zero abbonamenti. Paghi solo se sei al concerto.
            </h3>
            <p className="text-xs sm:text-sm text-[#94a3b8]">
              A differenza dei siti di secondary ticketing o bot loschi, FastBuyTicket non lucra se non vince per te.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-[#1e293b] border border-[#334155] rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <span className="font-bold text-sm">0€</span>
              </div>
              <h4 className="font-bold text-white text-base">1. Attivazione a Costo Zero</h4>
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                Incolli il link da smartphone o pc e pre-autorizzi Stripe con 0,00€ addebitati. Non ti viene scalato un solo centesimo al momento della prenotazione.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#38bdf8]/10 border border-[#38bdf8]/30 flex items-center justify-center text-[#38bdf8]">
                <Radio className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-white text-base">2. Radar Drop Sincronizzato</h4>
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                I nostri worker ad altissima velocità monitorano i gateway ufficiali e compilano l&apos;acquisto non appena si aprono i varchi per i biglietti.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-white text-base">3. Garanzia No-Cure No-Pay</h4>
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                Se l&apos;evento è sold-out in anticipo e non riusciamo ad acquistare i biglietti, il blocco decade all&apos;istante a costo zero. Paghi la commissione solo a biglietto in tasca.
              </p>
            </div>
          </div>
        </section>

        {/* 6. COMPARISON TABLE: TRADITIONAL VS FASTBUYTICKET */}
        <section className="bg-[#182234] border border-[#334155] rounded-3xl p-6 sm:p-8 space-y-6">
          <h3 className="text-xl font-bold text-white text-center">
            Perché FastBuyTicket conviene sempre
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="border-b border-[#334155] text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Caratteristica</th>
                  <th className="py-3 px-4 text-slate-500">Secondary Ticketing / Bagarini</th>
                  <th className="py-3 px-4 text-emerald-400 font-bold bg-emerald-950/20">FastBuyTicket (Ufficiale)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#334155]/60">
                <tr>
                  <td className="py-3 px-4 font-semibold text-white">Prezzo Biglietto</td>
                  <td className="py-3 px-4 text-red-400">Ricarichi del 300% - 500%</td>
                  <td className="py-3 px-4 text-emerald-300 font-semibold bg-emerald-950/10">Prezzo nominale ufficiale circuito</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-white">Costi Iniziali / Anticipo</td>
                  <td className="py-3 px-4 text-slate-400">Pagamento immediato totale a rischio truffa</td>
                  <td className="py-3 px-4 text-emerald-300 font-semibold bg-emerald-950/10">0,00€ oggi (Pre-auth Stripe)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-white">Se i biglietti finiscono</td>
                  <td className="py-3 px-4 text-slate-400">Soldi bloccati o rimborsi complessi</td>
                  <td className="py-3 px-4 text-emerald-300 font-semibold bg-emerald-950/10">Zero addebito (100% No-Cure No-Pay)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-white">Accessibilità Smartphone</td>
                  <td className="py-3 px-4 text-slate-400">Siti lenti con code infinite</td>
                  <td className="py-3 px-4 text-emerald-300 font-semibold bg-emerald-950/10">Web Concierge senza installazione app</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 7. FAQ ANTI-OBIEZIONE */}
        <section className="max-w-3xl mx-auto space-y-6 pt-6 border-t border-[#334155]/60">
          <div className="text-center space-y-2">
            <h3 className="text-xl font-bold text-white">Domande Frequenti</h3>
            <p className="text-xs text-[#94a3b8]">Tutto quello che c&apos;è da sapere sulla modalità Web Concierge</p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-4 space-y-1.5">
              <h4 className="font-bold text-white text-sm">Cosa succede se i biglietti terminano prima?</h4>
              <p className="text-[#94a3b8] leading-relaxed">
                Non paghi assolutamente nulla. Se non riusciamo ad acquistare il tuo biglietto, la pre-autorizzazione Stripe decade all&apos;istante e il costo per te è pari a 0,00€.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-4 space-y-1.5">
              <h4 className="font-bold text-white text-sm">Devo installare qualcosa sul mio smartphone Android o iPhone?</h4>
              <p className="text-[#94a3b8] leading-relaxed">
                No, nessuna installazione richiesta. Con la modalità Web Concierge puoi fare tutto dal browser del tuo telefono (Safari, Chrome mobile, ecc.). Ci pensa la nostra infrastruttura cloud a monitorare il drop.
              </p>
            </div>

            <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-4 space-y-1.5">
              <h4 className="font-bold text-white text-sm">Quali circuiti di biglietteria sono supportati?</h4>
              <p className="text-[#94a3b8] leading-relaxed">
                Supportiamo TicketOne, Ticketmaster, Vivaticket e Ciaotickets, oltre all&apos;ambiente Mock Sandbox per verificare la procedura di test in tempo reale.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* 8. MOBILE STICKY BOTTOM BAR ERGONOMICA (HIGH CRO & SAFE AREA SAFE) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#0f172a]/95 backdrop-blur-md border-t border-[#334155] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:hidden shadow-[0_-8px_20px_rgba(0,0,0,0.4)]">
        {!confirmedBooking ? (
          <button
            onClick={() => {
              if (currentStep === 1 && !eventUrl.trim()) {
                scrollToFunnel();
              } else if (currentStep === 1) {
                handleNextStep();
                scrollToFunnel();
              } else if (currentStep === 2) {
                handleNextStep();
                scrollToFunnel();
              } else {
                scrollToFunnel();
              }
            }}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.35)] cursor-pointer active:scale-[0.99] transition-transform min-h-[48px]"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>
              {currentStep === 1
                ? "Continua: Dati Contatto (0€)"
                : currentStep === 2
                ? "Procedi: Verifica 0,00€"
                : "🎯 Attiva Drop a 0€ di anticipo"}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            onClick={scrollToFunnel}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(99,102,241,0.35)] cursor-pointer min-h-[48px]"
          >
            <Radio className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
            <span>Vedi Radar Drop ({confirmedBooking.trackingCode})</span>
          </button>
        )}
      </div>

      {/* 9. FOOTER */}
      <footer className="border-t border-[#334155]/80 bg-[#0f172a] py-8 text-xs text-[#94a3b8] mt-16">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="text-base">⚡</span>
            <span className="font-black text-white text-sm">FastBuyTicket</span>
            <span className="text-[10px] text-slate-500 font-mono">Mobile Concierge &amp; Extension v2.4</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <span>Privacy Policy</span>
            <span>•</span>
            <span>Termini Garanzia No-Cure No-Pay</span>
            <span>•</span>
            <span>Supporto Drop 24/7</span>
          </div>

          <div className="text-[11px] text-slate-500">
            © {new Date().getFullYear()} FastBuyTicket. Nessun costo anticipato.
          </div>
        </div>
      </footer>
    </div>
  );
}
