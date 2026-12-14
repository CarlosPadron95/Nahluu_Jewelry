// Plantilla común a todas las páginas de la tienda, en su idioma (/es o /en).
import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { CartProvider } from "@/components/cart/cart-context";
import CartDrawer from "@/components/cart/CartDrawer";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import { siteConfig } from "@/config/site";
import { cormorant, jost } from "@/fonts";
import { routing } from "@/i18n/routing";

import "../globals.css";

// Las páginas de cada idioma se preparan al compilar (más rápidas)
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Datos para Google y las redes sociales en cada idioma
export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: t("title"),
      // Las demás páginas: «Collares · Nahluu Jewelry»
      template: `%s · ${siteConfig.name}`,
    },
    description: t("description"),
    // Le dice a Google que existe la misma web en el otro idioma
    alternates: {
      languages: { es: "/es", en: "/en", "x-default": "/es" },
    },
    openGraph: {
      siteName: siteConfig.name,
      locale: locale === "es" ? "es_ES" : "en_GB",
      type: "website",
    },
  };
}

// Color de la barra del navegador en el móvil (blanco, como la cabecera)
export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  // Si alguien escribe un idioma que no tenemos (/fr), página 404
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Permite preparar las páginas al compilar sabiendo el idioma
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "common" });
  // Textos que necesitan los componentes interactivos del navegador
  const messages = await getMessages({ locale });

  return (
    <html lang={locale} className={`${cormorant.variable} ${jost.variable}`}>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {/* La cesta (guardada en el navegador) está disponible en toda la tienda */}
          <CartProvider>
            <a href="#contenido" className="skip-link">
              {t("skipToContent")}
            </a>
            <Header locale={locale} />
            <main id="contenido">{children}</main>
            <Footer locale={locale} />
            {/* Cesta lateral: la abren la bolsa de la cabecera y los botones de añadir */}
            <CartDrawer />
          </CartProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
