import { LicenseProduct } from "@/types/ticket";

export const SINGLE_LICENSE_PRODUCT: LicenseProduct = {
  id: "fastbuy-full-access",
  name: "FastBuyTicket Pro - Licenza Illimitata",
  priceCents: 2900, // €29.00 una tantum
  badge: "Accesso Completo",
  description:
    "Tutto incluso, zero complicazioni. L'assistente personale definitivo per acquistare biglietti al secondo esatto del drop.",
  features: [
    "Tutte le piattaforme supportate (TicketOne, Ticketmaster, Vivaticket, Ciaotickets)",
    "Compilazione istantanea al millisecondo e bypass code",
    "Monitoraggio continuo dei drop e countdown integrato",
    "Garanzia 100% No-Cure, No-Pay (Stripe Pre-Auth Safe)",
    "Dati e carte protetti esclusivamente in locale sul tuo browser",
    "Aggiornamenti continui e supporto prioritario a vita",
  ],
  supportedCircuits: [
    "TicketOne",
    "Ticketmaster",
    "Vivaticket",
    "Ciaotickets",
    "Mock Sandbox",
  ],
};
