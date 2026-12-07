// Tienda: todas las piezas (/es/tienda · /en/shop).
//
// Lo que se elige (orden, «Destacadas», «Ver más piezas») va en la dirección:
//   /es/tienda?sort=newest      → el enlace «Novedades» del menú
//   /es/tienda?featured=true    → el enlace «Destacadas» del menú
//
// Las piezas dependen de la dirección, así que se preparan en cada visita
// (dentro de <Suspense>): mientras llegan, se ven unas tarjetas grises.
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import CatalogSkeleton from "@/components/catalog/CatalogSkeleton";
import CatalogView from "@/components/catalog/CatalogView";
import { getCatalogProducts, getCategories } from "@/lib/catalog";
import { parseCatalogParams } from "@/lib/catalog-params";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tienda">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });
  return {
    title: t("shopTitle"),
    description: t("shopDescription"),
    alternates: pageAlternates(locale, "/tienda"),
  };
}

export default function ShopPage(props: PageProps<"/[locale]/tienda">) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <ShopContent {...props} />
    </Suspense>
  );
}

async function ShopContent({ params, searchParams }: PageProps<"/[locale]/tienda">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("catalog");

  // En la tienda, la categoría va en la ruta (/tienda/collares), no detrás del ?
  const state = { ...parseCatalogParams(await searchParams), category: undefined };

  // Las dos peticiones a la vez
  const [categories, result] = await Promise.all([
    getCategories(locale),
    getCatalogProducts(locale, { featuredOnly: state.featuredOnly, sort: state.sort }, state.page),
  ]);

  return (
    <CatalogView
      scope={{ kind: "shop" }}
      state={state}
      categories={categories.filter((category) => category.product_count > 0)}
      result={result}
      header={{
        eyebrow: t("shopEyebrow"),
        title: state.featuredOnly ? t("featuredTitle") : t("shopTitle"),
        intro: t("shopIntro"),
      }}
    />
  );
}
