import type { Metadata } from "next";
import { Suspense } from "react";
import { Bebas_Neue, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { OpaqueProvider } from "@/lib/opaque-store";
import { Navbar } from "@/components/Navbar";

const bebasNeue = Bebas_Neue({
  weight: "400",
  variable: "--font-bebas-neue",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OPAQUE — Private Tokenized Equities Venue on Base",
  description:
    "Sealed-bid batch exchange for onchain equities with zero reveals and provable ZK track records on Base.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bebasNeue.variable} ${jetbrainsMono.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-dossier-grid text-[#070707]">
        <OpaqueProvider>
          <Suspense fallback={<div className="h-16 border-b border-[#0A0A0A] bg-white" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <footer className="border-t border-[#0A0A0A] bg-white">
            <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-2 px-6 py-4 font-mono text-[11px] text-neutral-500">
              <span>OPAQUE PROTOCOL // SEALED-BID BATCH EXCHANGE ON BASE</span>
              <span>ENCRYPTED STATE (INCO LIGHTNING) + GROTH16 ZK TRACK RECORDS</span>
            </div>
          </footer>
        </OpaqueProvider>
      </body>
    </html>
  );
}
