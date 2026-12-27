import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "./i18n";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
    title: { default: "CryptoX — Crypto markets, made clear", template: "%s | CryptoX" },
    description: "A focused crypto market dashboard for spot orders, portfolio tracking, withdrawals, and account support.",
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
    openGraph: { title: "CryptoX — Crypto markets, made clear", description: "A focused dashboard for exploring spot crypto markets." },
    twitter: { card: "summary", title: "CryptoX — Crypto markets, made clear", description: "A focused dashboard for exploring spot crypto markets." },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={geist.variable}><LanguageProvider>{children}</LanguageProvider></body></html>;
}
