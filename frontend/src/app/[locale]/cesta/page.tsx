// Página de la cesta: /es/cesta · /en/bag
//
// La cesta está guardada en el navegador del cliente, así que la pinta
// CartPageView en el navegador. El servidor solo prepara las 4 piezas destacadas
// que se ven cuando la cesta está vacía (las mismas que elige Andrea para la portada).
//
// No se enseña en Google (noindex): cada cliente ve una cesta distinta.
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import CartPageView from "@/components/cart/CartPageView";
import ProductRow from "@/components/product/ProductRow";
import { getHomeProducts } from "@/lib/catalog";
import { pageAlternates } from "@/lib/seo";

// Piezas destacadas debajo de «Tu cesta está vacía»
const FEATURED_COUNT = 4;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/cesta">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cartPage" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: true },
    alternates: pageAlternates(locale, "/cesta"),
  };
}

export default async function CartPage({ params }: PageProps<"/[locale]/cesta">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, products] = await Promise.all([getTranslations("cartPage"), getHomeProducts(locale)]);
  const featured = products.slice(0, FEATURED_COUNT);

  return (
    <CartPageView
      featured={
        featured.length > 0 ? (
          <ProductRow
            id="piezas-destacadas"
            eyebrow={t("featuredEyebrow")}
            title={t("featuredTitle")}
            products={featured}
          />
        ) : null
      }
    />
  );
}
