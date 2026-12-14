import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SiteThemeProvider } from "@/components/providers/SiteThemeProvider";
import { LiquidGlassBackground } from "@/components/ui/LiquidGlassBackground";
import { AppleSpatialCursor } from "@/components/ui/AppleSpatialCursor";
import { SecretAdminGateTrigger } from "@/components/ui/SecretAdminGateTrigger";
import { VisitTracker } from "@/components/providers/VisitTracker";
import { fetchSettings } from "@/lib/data";
import { darkenHex, hexToRgba, mixHex } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-inter",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title:
    "ALAMDA CREACTIVE STUDIO | Jasa Desain Feed Carousel & Instastory Estetik",
  description:
    "Jasa desain feed Instagram & Instastory custom dari nol: seamless carousel, editorial typography, moody cinematic, hingga magazine layout oleh ALAMDA CREACTIVE STUDIO, Yogyakarta.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Alamda Studio",
  },
  keywords: [
    "ALAMDA CREACTIVE STUDIO",
    "PT Alamda Creactive Studio",
    "jasa desain feed instagram",
    "jasa desain instastory",
    "carousel instagram estetik",
    "editorial typography feed",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBFBFD" },
    { media: "(prefers-color-scheme: dark)", color: "#1C1C1C" },
  ],
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var mode = localStorage.getItem('daofeed_theme_mode') || 'auto';
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (mode === 'dark' || (mode === 'auto' && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialSettings = await fetchSettings();
  const accentHex = initialSettings.accent_color || "#0071E3";
  const neonHex = initialSettings.dark_neon_color || "#A855F7";
  const lightHl1 = hexToRgba(mixHex(accentHex, "#141418", 0.56), 0.95);
  const lightHl2 = hexToRgba(mixHex(accentHex, "#101014", 0.36), 0.94);
  const lightHl3 = hexToRgba(mixHex(accentHex, "#141418", 0.48), 0.96);
  const darkHl1 = hexToRgba(mixHex(neonHex, "#18181B", 0.48), 0.92);
  const darkHl2 = hexToRgba(mixHex(neonHex, "#141417", 0.3), 0.9);
  const darkHl3 = hexToRgba(mixHex(neonHex, "#18181B", 0.42), 0.93);
  const initialThemeVarsCss = `:root{--accent-color:${accentHex};--accent-soft:${hexToRgba(accentHex, 0.14)};--accent-hover:${darkenHex(accentHex, 14)};--neon-color:${neonHex};--neon-glow-subtle:${hexToRgba(neonHex, 0.1)};--neon-glow-soft:${hexToRgba(neonHex, 0.22)};--neon-glow-showcase:${hexToRgba(neonHex, 0.52)};--neon-border:${hexToRgba(neonHex, 0.34)};--highlight-bg-1:${lightHl1};--highlight-bg-2:${lightHl2};--highlight-bg-3:${lightHl3};--highlight-sheen:${hexToRgba(accentHex, 0.28)};--highlight-border:${hexToRgba(accentHex, 0.5)};--highlight-glow:${hexToRgba(accentHex, 0.24)};}html.dark{--highlight-bg-1:${darkHl1};--highlight-bg-2:${darkHl2};--highlight-bg-3:${darkHl3};--highlight-sheen:${hexToRgba(neonHex, 0.28)};--highlight-border:${hexToRgba(neonHex, 0.55)};--highlight-glow:${hexToRgba(neonHex, 0.28)};}`;

  return (
    <html lang="id" className={inter.variable} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: initialThemeVarsCss }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen font-sans text-[#1D1D1F] antialiased dark:text-[#F1F5F9]">
        <SiteThemeProvider initialSettings={initialSettings}>
          <VisitTracker />
          <LiquidGlassBackground />
          <AppleSpatialCursor />
          <div className="relative z-10 w-full max-w-full overflow-x-clip">
            {children}
          </div>
          <SecretAdminGateTrigger />
        </SiteThemeProvider>
      </body>
    </html>
  );
}
