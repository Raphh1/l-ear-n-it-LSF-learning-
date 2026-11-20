import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { ConnectedPlayerBar } from "@/components/arcade/ConnectedPlayerBar";
import { ConnectedNewsTicker } from "@/components/arcade/ConnectedNewsTicker";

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

const fontVariables = [barlow, barlowCondensed].map(f => f.variable).join(" ");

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
      <body className="min-h-full flex flex-col bg-chalk stripes font-text text-night">
        <AuthProvider>
          <div className="sticky top-0 z-50">
            <Navbar />
            <ConnectedPlayerBar />
          </div>
          <ConnectedNewsTicker />
          <div className="flex flex-1 flex-col overflow-x-clip">{children}</div>
        </AuthProvider>
      </body>
    </html>
  );
}
