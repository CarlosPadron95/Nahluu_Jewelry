// Una colección: /es/colecciones/oceano · /en/collections/oceano
// (diseño «Colección v2» de Stitch: foto grande arriba, frase y piezas).
//
// Dentro de la colección también se puede filtrar por categoría:
//   /es/colecciones/oceano?category=collares
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import CatalogSkeleton from "@/components/catalog/CatalogSkeleton";
import CatalogView from "@/components/catalog/CatalogView";
import { getCatalogProducts, getCategories, getCollections } from "@/lib/catalog";
import { parseCatalogParams } from "@/lib/catalog-params";
import { pageAlternates } from "@/lib/seo";

type Props = PageProps<"/[locale]/colecciones/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const [t, collections] = await Promise.all([
    getTranslations({ locale, namespace: "catalog" }),
    getCollections(locale),
  ]);
  const collection = collections.find((item) => item.slug === slug);
  if (!collection) return {};

  return {
    title: collection.name,
    description: collection.description || t("collectionsDescription"),
    alternates: pageAlternates(locale, { pathname: "/colecciones/[slug]", params: { slug } }),
    // La foto de la colección, para cuando se comparte el enlace (WhatsApp, Instagram...)
    openGraph: collection.image ? { images: [{ url: collection.image.url }] } : undefined,
  };
}

export default function CollectionPage(props: Props) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CollectionContent {...props} />
    </Suspense>
  );
}

async function CollectionContent({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const [t, collections, categories] = await Promise.all([
    getTranslations("catalog"),
    getCollections(locale),
    getCategories(locale),
  ]);
  const collection = collections.find((item) => item.slug === slug);

  // Lista vacía = la API no responde: no sabemos si existe, así que no damos 404
  if (collections.length > 0 && !collection) {
    notFound();
  }

  const state = parseCatalogParams(await searchParams);
  const result = collection
    ? await getCatalogProducts(
        locale,
        {
          collection: slug,
          category: state.category,
          featuredOnly: state.featuredOnly,
          sort: state.sort,
        },
        state.page,
      )
    : null;

  return (
    <CatalogView
      scope={{ kind: "collection", slug }}
      state={state}
      categories={categories.filter((item) => item.product_count > 0)}
      result={result}
      header={{
        eyebrow: t("collectionEyebrow"),
        title: collection?.name ?? t("collectionsTitle"),
        intro: collection?.description || undefined,
        image: collection?.image,
      }}
    />
  );
}
