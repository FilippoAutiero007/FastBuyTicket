import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://fastbuyticket.vercel.app"),
  title: {
    default: "FastBuyTicket | Acquista i tuoi biglietti prima del sold out. In automatico.",
    template: "%s | FastBuyTicket",
  },
  description:
    "L'estensione per browser che automatizza compilazione e checkout sui principali siti di ticketing al secondo esatto del drop. TicketOne, Ticketmaster, Vivaticket, Ciaotickets.",
  keywords: [
    "FastBuyTicket",
    "estensione biglietti",
    "ticket drop bot",
    "ticketone bot",
    "ticketmaster bot",
    "checkout automatico biglietti",
    "garanzia no-cure no-pay",
  ],
  authors: [{ name: "FastBuyTicket Team" }],
  openGraph: {
    title: "FastBuyTicket | Personal Checkout Assistant",
    description:
      "Acquista i tuoi biglietti prima del sold out. Setup in 60 secondi, 100% in locale e garanzia No-Cure No-Pay.",
    url: "https://fastbuyticket.vercel.app",
    siteName: "FastBuyTicket",
    locale: "it_IT",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FastBuyTicket | Personal Checkout Assistant",
    description:
      "Acquista i tuoi biglietti prima del sold out. Setup in 60 secondi, 100% in locale e garanzia No-Cure No-Pay.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="it"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0f172a] text-[#f8fafc] selection:bg-indigo-500/30 selection:text-indigo-300">
        {children}
      </body>
    </html>
  );
}
