// Página de pago: /es/pagar · /en/checkout
//
// El servidor solo prepara la lista de países a los que se envía.
// El resto (la cesta, el formulario y el pago con Stripe) va en el navegador:
// ver components/checkout/CheckoutView.tsx.
//
// No se enseña en Google (noindex): es una página de cada cliente.
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import CheckoutView from "@/components/checkout/CheckoutView";
import { pageAlternates } from "@/lib/seo";
import { getShippingDestinations } from "@/lib/shipping";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/pagar">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
    alternates: pageAlternates(locale, "/pagar"),
  };
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/pagar">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const destinations = await getShippingDestinations(locale);

  return <CheckoutView destinations={destinations} />;
}
