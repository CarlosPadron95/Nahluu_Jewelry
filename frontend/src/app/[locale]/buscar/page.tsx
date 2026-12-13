// Resultados de búsqueda: /es/buscar?q=concha · /en/search?q=shell
//
// - Con algo buscado: las piezas que coinciden, con la misma rejilla, filtros
//   y «Ver más piezas» de la Tienda. Arriba, la caja para buscar otra cosa.
// - Sin nada buscado (/buscar a secas): la caja y las tarjetas del buscador.
//
// La API busca en el nombre y la descripción, en español y en inglés,
// sin importar acentos ni mayúsculas («corazon» encuentra «Corazón»).
//
// Las páginas de resultados no se enseñan en Google (noindex): no aportan
// nada que no esté ya en la Tienda y llenarían Google de páginas casi iguales.
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import CatalogHeader from "@/components/catalog/CatalogHeader";
import CatalogSkeleton from "@/components/catalog/CatalogSkeleton";
import CatalogView from "@/components/catalog/CatalogView";
import SearchForm from "@/components/search/SearchForm";
import SearchShortcuts from "@/components/search/SearchShortcuts";
import { getCatalogProducts, getCategories, getSearchShortcuts } from "@/lib/catalog";
import { parseCatalogParams, parseSearchQuery } from "@/lib/catalog-params";
import { pageAlternates } from "@/lib/seo";

import styles from "./page.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/buscar">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "search" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: true },
    alternates: pageAlternates(locale, "/buscar"),
  };
}

export default function SearchPage(props: PageProps<"/[locale]/buscar">) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <SearchContent {...props} />
    </Suspense>
  );
}

async function SearchContent({ params, searchParams }: PageProps<"/[locale]/buscar">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("search");

  const search = await searchParams;
  const query = parseSearchQuery(search.q);

  // Todavía no se ha buscado nada: la caja y las tarjetas
  if (!query) {
    const shortcuts = await getSearchShortcuts(locale);
    return (
      <>
        <CatalogHeader eyebrow={t("eyebrow")} title={t("emptyTitle")} />
        <div className={styles.searchBox}>
          <SearchForm onCream />
          <p className={styles.hint}>{t("emptyQuery")}</p>
        </div>
        <div className={styles.shortcuts}>
          <SearchShortcuts data={shortcuts} />
        </div>
      </>
    );
  }

  const state = parseCatalogParams(search);
  const [categories, result] = await Promise.all([
    getCategories(locale),
    getCatalogProducts(
      locale,
      {
        search: query,
        category: state.category,
        featuredOnly: state.featuredOnly,
        sort: state.sort,
      },
      state.page,
    ),
  ]);

  return (
    <CatalogView
      scope={{ kind: "search", query }}
      state={state}
      categories={categories.filter((category) => category.product_count > 0)}
      result={result}
      header={{ eyebrow: t("eyebrow"), title: t("resultsTitle", { query }) }}
      headerExtra={
        <div className={styles.searchBox}>
          {/* key: si se busca otra cosa, la caja se vuelve a crear con el texto nuevo */}
          <SearchForm key={query} defaultValue={query} onCream />
        </div>
      }
      emptyText={t("noResults", { query })}
    />
  );
}
