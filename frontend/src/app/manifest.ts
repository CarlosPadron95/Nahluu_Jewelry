// Datos de la web para los móviles Android (/manifest.webmanifest).
//
// Sirve, sobre todo, para que «Añadir a la pantalla de inicio» use nuestro icono:
// la N de Nahluu en un cuadrado blanco (los mismos dibujos que el favicon).
// El icono del iPhone es app/apple-icon.png y el de la pestaña, app/icon.svg y app/favicon.ico.
import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: "Nahluu",
    description:
      "Joyas hechas a mano en Gran Canaria en plata 925 chapada en oro. Collares y pendientes con alma de océano.",
    start_url: "/",
    // Se abre como una web normal, dentro del navegador
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
