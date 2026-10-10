import { z } from "zod";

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
