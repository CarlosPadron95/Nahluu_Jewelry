// Página a la que vuelve Stripe después de pagar: /es/pedido · /en/order
// (con ?session_id=cs_... en la dirección).
//
// Todo pasa en el navegador (ver components/checkout/OrderConfirmation.tsx):
// lee session_id de la dirección y pregunta a Django cómo ha ido el pago.
// Suspense hace falta porque la dirección (?session_id=) solo se conoce al visitarla.
//
// No se enseña en Google (noindex): es una página de cada cliente.
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import OrderConfirmation from "@/components/checkout/OrderConfirmation";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/pedido">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "order" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
    alternates: pageAlternates(locale, "/pedido"),
  };
}

export default async function OrderPage({ params }: PageProps<"/[locale]/pedido">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <OrderConfirmation />
    </Suspense>
  );
}
