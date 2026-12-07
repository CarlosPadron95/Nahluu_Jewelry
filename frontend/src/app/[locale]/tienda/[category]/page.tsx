// Una categoría de la tienda: /es/tienda/collares · /en/shop/collares
//
// Si la categoría no existe, página 404.
// Si la API no responde, la página se ve igual pero con un mensaje en vez de piezas.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import CatalogSkeleton from "@/components/catalog/CatalogSkeleton";
import CatalogView from "@/components/catalog/CatalogView";
import { getCatalogProducts, getCategories } from "@/lib/catalog";
import { parseCatalogParams } from "@/lib/catalog-params";
import { pageAlternates } from "@/lib/seo";

type Props = PageProps<"/[locale]/tienda/[category]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, category: slug } = await params;
  const [t, categories] = await Promise.all([
    getTranslations({ locale, namespace: "catalog" }),
    getCategories(locale),
  ]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) return {};

  return {
    title: category.name,
    description: t("categoryDescription", { category: category.name }),
    alternates: pageAlternates(locale, {
      pathname: "/tienda/[category]",
      params: { category: slug },
    }),
  };
}

export default function CategoryPage(props: Props) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CategoryContent {...props} />
    </Suspense>
  );
}

async function CategoryContent({ params, searchParams }: Props) {
  const { locale, category: slug } = await params;
  setRequestLocale(locale);

  const [t, categories] = await Promise.all([getTranslations("catalog"), getCategories(locale)]);
  const category = categories.find((item) => item.slug === slug);

  // Lista vacía = la API no responde: no sabemos si existe, así que no damos 404
  if (categories.length > 0 && !category) {
    notFound();
  }

  const state = { ...parseCatalogParams(await searchParams), category: slug };
  const result = category
    ? await getCatalogProducts(
        locale,
        { category: slug, featuredOnly: state.featuredOnly, sort: state.sort },
        state.page,
      )
    : null;

  return (
    <CatalogView
      scope={{ kind: "shop" }}
      state={state}
      categories={categories.filter((item) => item.product_count > 0)}
      result={result}
      header={{
        eyebrow: t("shopEyebrow"),
        title: category?.name ?? t("shopTitle"),
        intro: t("categoryIntro"),
      }}
    />
  );
}
