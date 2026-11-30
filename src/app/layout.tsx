import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteThemeProvider } from "@/components/providers/SiteThemeProvider";
import { LiquidGlassBackground } from "@/components/ui/LiquidGlassBackground";
import { DevicePreviewSwitcher } from "@/components/ui/DevicePreviewSwitcher";
import { SecretAdminGateTrigger } from "@/components/ui/SecretAdminGateTrigger";
import { fetchSettings } from "@/lib/data";

export const metadata: Metadata = {
  title:
    "ALAMDA CREACTIVE STUDIO — Jasa Desain Feed Carousel & Instastory Estetik",
  description:
    "Turning your moments into aesthetic digital masterpieces. Jasa desain feed Instagram & Instastory kekinian — seamless carousel, editorial typography, moody cinematic, hingga magazine layout oleh ALAMDA CREACTIVE STUDIO (PT Alamda Creactive Studio, Yogyakarta).",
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

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans text-[#1D1D1F] antialiased dark:text-[#F1F5F9]">
        <SiteThemeProvider initialSettings={initialSettings}>
          <LiquidGlassBackground />
          <div className="relative z-10">{children}</div>
          <DevicePreviewSwitcher />
          <SecretAdminGateTrigger />
        </SiteThemeProvider>
      </body>
    </html>
  );
}
