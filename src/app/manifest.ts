import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ALAMDA CREACTIVE STUDIO · Admin",
    short_name: "Alamda Studio",
    description:
      "Aplikasi Admin ALAMDA CREACTIVE STUDIO: Dashboard Keuangan, Tracking Order, Invoicing, Database Klien, dan Portofolio.",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#1C1C1C",
    theme_color: "#1C1C1C",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
