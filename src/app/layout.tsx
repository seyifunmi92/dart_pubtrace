import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { GrainOverlay } from "@/components/GrainOverlay";
import "./globals.css";

const displayFont = Space_Grotesk({
  variable: "--font-display-raw",
  subsets: ["latin"],
});

const sansFont = Inter({
  variable: "--font-sans-raw",
  subsets: ["latin"],
});

const monoFont = JetBrains_Mono({
  variable: "--font-mono-raw",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PubTrace: pub.dev download history, honestly",
  description:
    "pub.dev shows you 30 days. PubTrace shows your whole year, computed live from the public pub.dev API.",
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("pubtrace-theme");
    var theme = stored === "light" || stored === "dark"
      ? stored
      : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable} h-full antialiased`}
    >
      <head>
        <Script id="pubtrace-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
      </head>
      <body className="min-h-full flex flex-col">
        <GrainOverlay />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
