import { NextRequest, NextResponse } from "next/server";
import {
  ConciergeRequestSchema,
  ConciergeDropBooking,
  detectCircuitFromUrl,
  SupportedCircuit,
} from "@/types/ticket";
import { randomUUID } from "crypto";

function extractEventTitle(url: string, circuit: SupportedCircuit): string {
  try {
    const parsed = new URL(url);
    const pathParts = parsed.pathname.split("/").filter(Boolean);
    const lastPart = pathParts[pathParts.length - 1] || "Live Concert";
    const cleaned = decodeURIComponent(lastPart)
      .replace(/[-_]/g, " ")
      .replace(/\.(html|php|aspx)/g, "")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    
    if (circuit === "ticketone") return `${cleaned} (TicketOne)`;
    if (circuit === "ticketmaster") return `${cleaned} (Ticketmaster)`;
    if (circuit === "vivaticket") return `${cleaned} (Vivaticket)`;
    if (circuit === "ciaotickets") return `${cleaned} (Ciaotickets)`;
    if (circuit === "sandbox") return `Sandbox Live Drop Test`;
    return cleaned;
  } catch {
    return "Evento Live Selezionato";
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = ConciergeRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Dati richiesta non validi",
          details: parseResult.error.format(),
        },
        { status: 400 }
      );
    }

    const {
      eventUrl,
      sectorPreference,
      quantity,
      maxPricePerTicketEur,
      buyer,
      paymentMethod,
    } = parseResult.data;

    const detectedCircuit = detectCircuitFromUrl(eventUrl) || "ticketone";
    const eventTitle = extractEventTitle(eventUrl, detectedCircuit);

    const bookingId = `fbt_concierge_${randomUUID().slice(0, 8)}`;
    const rawCode = randomUUID().replace(/-/g, "").toUpperCase();
    const trackingCode = `DROP-${rawCode.slice(0, 4)}-${rawCode.slice(4, 8)}`;

    const booking: ConciergeDropBooking = {
      bookingId,
      trackingCode,
      circuit: detectedCircuit,
      eventTitle,
      eventUrl,
      sectorPreference,
      quantity,
      maxBudgetEur: maxPricePerTicketEur * quantity,
      successFeePercent: 12, // 12% success-fee solo a checkout riuscito
      upfrontFeeEur: 0,
      buyer,
      stripeHold: {
        setupIntentId: `seti_fbt_${randomUUID().slice(0, 14)}`,
        status: "preauthorized_hold",
        amountChargedNowEur: 0,
        clientSecret: `seti_secret_${randomUUID().slice(0, 16)}`,
      },
      status: "armed",
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      data: {
        booking,
        paymentMethod,
        message:
          "Drop Concierge armato con successo! 0,00€ addebitati oggi. Il worker effettuerà l'acquisto all'istante del drop.",
      },
    });
  } catch (err: unknown) {
    console.error("Errore concierge booking:", err);
    return NextResponse.json(
      { success: false, error: "Errore interno durante la prenotazione Drop" },
      { status: 500 }
    );
  }
}
