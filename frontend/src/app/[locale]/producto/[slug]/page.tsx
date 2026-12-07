// Ficha de producto: /es/producto/collar-marea · /en/product/collar-marea
//
// - Si la pieza no existe (o no está publicada), página 404.
// - Si la API no responde, un mensaje y un enlace a la tienda.
// - Lleva los datos para Google (precio, stock y fotos) en un <script> invisible.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import ProductSkeleton from "@/components/product/ProductSkeleton";
import ProductView from "@/components/product/ProductView";
import { siteConfig } from "@/config/site";
import { getPathname, Link } from "@/i18n/navigation";
import { getProduct } from "@/lib/catalog";
import { pageAlternates, productJsonLd, toJsonLdScript } from "@/lib/seo";

import styles from "./page.module.css";

type Props = PageProps<"/[locale]/producto/[slug]">;

// Google enseña unos 155 caracteres de descripción
const META_DESCRIPTION_LENGTH = 155;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const [t, result] = await Promise.all([
    getTranslations({ locale, namespace: "productPage" }),
    getProduct(locale, slug),
  ]);
  if (result.status !== "ok") return {};

  const product = result.data;
  const firstImage = product.images[0];
  return {
    title: product.name,
    description: shorten(product.description) || t("metaDescription", { name: product.name }),
    alternates: pageAlternates(locale, { pathname: "/producto/[slug]", params: { slug } }),
    // La primera foto, para cuando se comparte el enlace (WhatsApp, Instagram...)
    openGraph: firstImage
      ? {
          images: [
            {
              url: firstImage.url,
              width: firstImage.width ?? undefined,
              height: firstImage.height ?? undefined,
              alt: firstImage.alt || product.name,
            },
          ],
        }
      : undefined,
  };
}

export default function ProductPage(props: Props) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent {...props} />
    </Suspense>
  );
}

async function ProductContent({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const result = await getProduct(locale, slug);

  if (result.status === "not-found") {
    notFound();
  }

  if (result.status === "error") {
    const t = await getTranslations("productPage");
    return (
      <div className={styles.error} role="alert">
        <p>{t("error")}</p>
        <Link href="/tienda" className={styles.errorLink}>
          {t("backToShop")}
        </Link>
      </div>
    );
  }

  const product = result.data;
  const url =
    siteConfig.url +
    getPathname({ locale, href: { pathname: "/producto/[slug]", params: { slug } } });

  return (
    <>
      <ProductView product={product} />
      {/* Datos para Google: no se ven en la página */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdScript(productJsonLd(product, url)) }}
      />
    </>
  );
}

/** Recorta un texto largo sin partir palabras: «Una pequeña brújula para…» */
function shorten(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= META_DESCRIPTION_LENGTH) return clean;
  const cut = clean.slice(0, META_DESCRIPTION_LENGTH - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}
