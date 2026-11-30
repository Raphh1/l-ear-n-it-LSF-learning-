import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Barlow, Barlow_Condensed, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { ConnectedPlayerBar } from "@/components/arcade/ConnectedPlayerBar";

// Polices de l'ancien style, encore utilisées par les pages pas encore migrées (retirées au lot 9)
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
});

const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-atkinson",
});

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-barlow",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700", "800"],
  style: ["normal", "italic"],
  variable: "--font-barlow-condensed",
});

const fontVariables = [bricolage, atkinson, barlow, barlowCondensed].map(f => f.variable).join(" ");

export const metadata: Metadata = {
  title: "L-ear-n-it LSF",
  description: "Apprenez la langue des signes française",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "L-ear-n-it LSF",
  },
  formatDetection: { telephone: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${fontVariables} h-full antialiased`}>
      <head>
        <meta name="theme-color" content="#ffffff" />
        <link rel="apple-touch-icon" href="/icon.svg" />
      </head>
      <body className="min-h-full flex flex-col bg-white font-text text-night">
        <AuthProvider>
          <div className="sticky top-0 z-50">
            <Navbar />
            <ConnectedPlayerBar />
          </div>
          <div className="flex flex-1 flex-col">{children}</div>
        </AuthProvider>
      </body>
    </html>
  );
}
