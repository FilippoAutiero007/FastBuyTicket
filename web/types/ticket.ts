import { z } from "zod";

export type SupportedCircuit =
  | "ticketone"
  | "ticketmaster"
  | "vivaticket"
  | "ciaotickets"
  | "sandbox";

export const URL_CIRCUIT_REGEX = {
  ticketone: /^https?:\/\/(www\.)?ticketone\.it\/.+/i,
  ticketmaster: /^https?:\/\/(www\.)?ticketmaster\.(it|com)\/.+/i,
  vivaticket: /^https?:\/\/(www\.)?vivaticket\.(com|it)\/.+/i,
  ciaotickets: /^https?:\/\/(www\.)?ciaotickets\.com\/.+/i,
  sandbox: /^https?:\/\/.*(sandbox|mock|localhost|fastbuyticket).*/i,
};

export function detectCircuitFromUrl(url: string): SupportedCircuit | null {
  if (!url) return null;
  const trimmed = url.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (URL_CIRCUIT_REGEX.ticketone.test(normalized) || /ticketone\.it/i.test(normalized)) return "ticketone";
  if (URL_CIRCUIT_REGEX.ticketmaster.test(normalized) || /ticketmaster\.(it|com)/i.test(normalized)) return "ticketmaster";
  if (URL_CIRCUIT_REGEX.vivaticket.test(normalized) || /vivaticket\.(com|it)/i.test(normalized)) return "vivaticket";
  if (URL_CIRCUIT_REGEX.ciaotickets.test(normalized) || /ciaotickets\.com/i.test(normalized)) return "ciaotickets";
  if (URL_CIRCUIT_REGEX.sandbox.test(normalized) || /sandbox|mock|fastbuyticket/i.test(normalized)) return "sandbox";
  return null;
}

export const ConciergeRequestSchema = z.object({
  eventUrl: z.string().url("Inserisci un link URL valido (es. ticketone.it/event/...)"),
  circuit: z.enum([
    "ticketone",
    "ticketmaster",
    "vivaticket",
    "ciaotickets",
    "sandbox",
    "auto",
  ]).default("auto"),
  sectorPreference: z.enum(["parterre", "tribuna_numerata", "primo_anello", "qualsiasi"]).default("qualsiasi"),
  quantity: z.number().min(1).max(6).default(2),
  maxPricePerTicketEur: z.number().min(10).max(500).default(90),
  buyer: z.object({
    fullName: z.string().min(2, "Inserisci il nome e cognome completo"),
    email: z.string().email("Inserisci un indirizzo email valido"),
    phone: z.string().min(8, "Inserisci un numero di telefono valido per le notifiche WhatsApp/SMS"),
  }),
  paymentMethod: z.enum(["apple_pay", "google_pay", "card"]).default("card"),
});

export type ConciergeRequest = z.infer<typeof ConciergeRequestSchema>;

export interface ConciergeDropBooking {
  bookingId: string;
  trackingCode: string;
  circuit: SupportedCircuit;
  eventTitle: string;
  eventUrl: string;
  sectorPreference: string;
  quantity: number;
  maxBudgetEur: number;
  successFeePercent: number;
  upfrontFeeEur: 0;
  buyer: {
    fullName: string;
    email: string;
    phone: string;
  };
  stripeHold: {
    setupIntentId: string;
    status: "preauthorized_hold" | "ready_for_drop";
    amountChargedNowEur: 0;
    clientSecret: string;
  };
  status: "armed" | "radar_monitoring" | "secured" | "cancelled";
  createdAt: string;
}

export interface LicenseProduct {
  id: string;
  name: string;
  priceCents: number;
  badge: string;
  features: string[];
  description: string;
  supportedCircuits: string[];
}

export const BuyerSchema = z.object({
  fullName: z.string().min(2, "Inserisci il nome e cognome completo"),
  email: z.string().email("Inserisci un indirizzo email valido"),
});

export const CheckoutPayloadSchema = z.object({
  productId: z.string().default("fastbuy-full-access"),
  buyer: BuyerSchema,
  paymentMethod: z.enum(["card", "apple_pay", "google_pay", "paypal"]).default("card"),
});

export type CheckoutPayload = z.infer<typeof CheckoutPayloadSchema>;

export interface LicenseOrder {
  orderId: string;
  licenseKey: string;
  productName: string;
  totalAmountCents: number;
  buyerName: string;
  buyerEmail: string;
  createdAt: string;
  qrPayload: string;
  downloadUrl: string;
  status: "active" | "pending";
}
