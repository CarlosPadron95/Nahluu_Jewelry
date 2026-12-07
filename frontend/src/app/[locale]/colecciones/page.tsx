// Todas las colecciones: /es/colecciones · /en/collections
//
// No depende de nada de la dirección, así que se prepara al compilar
// y se actualiza sola cada pocos minutos (ver getCollections en lib/catalog.ts).
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import CatalogHeader from "@/components/catalog/CatalogHeader";
import CollectionCard from "@/components/catalog/CollectionCard";
import { getCollections } from "@/lib/catalog";
import { pageAlternates } from "@/lib/seo";

import styles from "./page.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/colecciones">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });
  return {
    title: t("collectionsTitle"),
    description: t("collectionsDescription"),
    alternates: pageAlternates(locale, "/colecciones"),
  };
}

export default async function CollectionsPage({ params }: PageProps<"/[locale]/colecciones">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, collections] = await Promise.all([getTranslations("catalog"), getCollections(locale)]);
  // Solo las colecciones que tienen alguna pieza a la venta
  const visible = collections.filter((collection) => collection.product_count > 0);

  return (
    <>
      <CatalogHeader
        eyebrow={t("shopEyebrow")}
        title={t("collectionsTitle")}
        intro={t("collectionsIntro")}
      />

      {visible.length > 0 ? (
        <ul className={styles.grid}>
          {visible.map((collection) => (
            <li key={collection.slug}>
              <CollectionCard collection={collection} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>{t("collectionsEmpty")}</p>
      )}
    </>
  );
}
