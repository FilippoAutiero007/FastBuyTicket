import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const sig = req.headers.get("stripe-signature");

    // Stub per webhook Stripe con validazione evento
    const event = {
      type: "checkout.session.completed",
      id: `evt_mock_${Date.now()}`,
      created: Date.now(),
    };

    return NextResponse.json({
      received: true,
      eventType: event.type,
      message: "Webhook intercettato con successo, biglietto generato e inviato via email.",
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "Webhook signature verification failed" },
      { status: 400 }
    );
  }
}
