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
      suppressHydrationWarning
      className={`${bebasNeue.variable} ${jetbrainsMono.variable} ${inter.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-white text-[#070707]"
      >
        <OpaqueProvider>
          <Suspense fallback={<div className="h-14 border-b border-[#0A0A0A] bg-white" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
        </OpaqueProvider>
      </body>
    </html>
  );
}
