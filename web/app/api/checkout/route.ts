import { NextRequest, NextResponse } from "next/server";
import { CheckoutPayloadSchema, LicenseOrder } from "@/types/ticket";
import { SINGLE_LICENSE_PRODUCT } from "@/lib/tickets";
import QRCode from "qrcode";
import { randomUUID } from "crypto";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = CheckoutPayloadSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Dati non validi",
          details: parseResult.error.format(),
        },
        { status: 400 }
      );
    }

    const { buyer, paymentMethod } = parseResult.data;
    const product = SINGLE_LICENSE_PRODUCT;

    const orderId = `lic_${randomUUID().slice(0, 8)}`;
    // Format: FBT-PRO-XXXX-XXXX
    const rawKey = randomUUID().replace(/-/g, "").toUpperCase();
    const licenseKey = `FBT-PRO-${rawKey.slice(0, 4)}-${rawKey.slice(4, 8)}-${rawKey.slice(8, 12)}`;

    // Payload codificato per il QR code di attivazione immediata nell'estensione
    const qrRawData = JSON.stringify({
      orderId,
      licenseKey,
      product: product.name,
      buyer: buyer.fullName,
      email: buyer.email,
      activatedAt: new Date().toISOString(),
      type: "fastbuy_license_key",
    });

    const qrDataUrl = await QRCode.toDataURL(qrRawData, {
      width: 320,
      margin: 2,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    });

    const order: LicenseOrder = {
      orderId,
      licenseKey,
      productName: product.name,
      totalAmountCents: product.priceCents,
      buyerName: buyer.fullName,
      buyerEmail: buyer.email,
      createdAt: new Date().toISOString(),
      qrPayload: qrDataUrl,
      downloadUrl: "/downloads/fastbuyticket-extension-latest.zip",
      status: "active",
    };

    return NextResponse.json({
      success: true,
      data: {
        order,
        paymentMethod,
        stripeSession: {
          clientSecret: `pi_fbt_${randomUUID().slice(0, 12)}_secret`,
          status: "succeeded",
        },
      },
    });
  } catch (err: unknown) {
    console.error("Errore checkout licenza:", err);
    return NextResponse.json(
      { success: false, error: "Errore interno durante il checkout" },
      { status: 500 }
    );
  }
}
