// Ficha de producto (diseño «Detalle de Producto v2» de Stitch):
//
//   Inicio / Tienda / Collares / Collar Marea          ← migas de pan
//   [Galería]   COLLARES · HECHO A MANO
//               Collar Marea
//               45,50 €  Impuestos incluidos
//               Cantidad − 1 +  [Añadir al carrito]
//               ▪ Envíos a todo el mundo ▪ Hecho a mano... ▪ Cambio fácil...
//               Descripción · Materiales y medidas · Cuidados · Envíos y cambios
//   También te puede gustar (4 piezas)
//
// La página (app/[locale]/producto/[slug]/page.tsx) busca la pieza y se la pasa aquí.
import { useLocale, useTranslations } from "next-intl";

import ProductCard from "@/components/product/ProductCard";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/money";
import type { ProductDetail } from "@/lib/types";

import ProductGallery from "./ProductGallery";
import ProductPurchase from "./ProductPurchase";
import styles from "./ProductView.module.css";

// «También te puede gustar»: 2 columnas en móvil y 4 en PC
const RELATED_SIZES = "(min-width: 1140px) 265px, (min-width: 900px) 24vw, 50vw";

export default function ProductView({ product }: { product: ProductDetail }) {
  const t = useTranslations("productPage");
  const tProduct = useTranslations("product");
  const tHome = useTranslations("home");
  const locale = useLocale();

  const price = formatPrice(product.price_cents, locale, product.currency);

  // Etiqueta de la foto (la misma prioridad que en las tarjetas)
  const label = product.is_sold_out
    ? { text: tProduct("soldOut"), kind: "soldOut" as const }
    : product.is_low_stock
      ? { text: tProduct("lowStock"), kind: "lowStock" as const }
      : product.is_new
        ? { text: tProduct("new"), kind: "new" as const }
        : undefined;

  // La descripción se escribe en el panel con saltos de línea: cada uno, un párrafo
  const paragraphs = product.description
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const careTips = [t("careTip1"), t("careTip2"), t("careTip3"), t("careTip4")];
  const perks = [tHome("trustShipping"), tHome("trustHandmade"), tHome("trustExchange")];

  return (
    <>
      <div className={styles.page}>
        {/* Migas de pan: dónde está la pieza dentro de la tienda */}
        <nav aria-label={t("breadcrumbLabel")} className={styles.breadcrumbs}>
          <ol>
            <li>
              <Link href="/">{t("home")}</Link>
            </li>
            <li>
              <Link href="/tienda">{t("shop")}</Link>
            </li>
            <li>
              <Link
                href={{
                  pathname: "/tienda/[category]",
                  params: { category: product.category.slug },
                }}
              >
                {product.category.name}
              </Link>
            </li>
            <li aria-current="page">{product.name}</li>
          </ol>
        </nav>

        <div className={styles.layout}>
          <ProductGallery images={product.images} name={product.name} label={label} />

          <div className={styles.info}>
            <p className={styles.eyebrow}>{t("eyebrow", { category: product.category.name })}</p>
            <h1 className={styles.name}>{product.name}</h1>
            <p className={styles.price}>
              {price}
              <span className={styles.tax}>{t("taxIncluded")}</span>
            </p>

            <ProductPurchase
              slug={product.slug}
              name={product.name}
              price={price}
              isSoldOut={product.is_sold_out}
              isLowStock={product.is_low_stock}
            />

            <ul className={styles.perks}>
              {perks.map((perk) => (
                <li key={perk}>{perk}</li>
              ))}
            </ul>

            {/* Apartados que se abren y cierran (<details> funciona sin JavaScript) */}
            <div className={styles.sections}>
              {paragraphs.length > 0 && (
                <details className={styles.section} open>
                  <summary className={styles.summary}>
                    {t("description")}
                    <span className={styles.plusMinus} aria-hidden="true" />
                  </summary>
                  <div className={styles.sectionBody}>
                    {paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </details>
              )}

              {product.details.length > 0 && (
                <details className={styles.section}>
                  <summary className={styles.summary}>
                    {t("details")}
                    <span className={styles.plusMinus} aria-hidden="true" />
                  </summary>
                  <ul className={`${styles.sectionBody} ${styles.list}`}>
                    {product.details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                </details>
              )}

              <details className={styles.section}>
                <summary className={styles.summary}>
                  {t("care")}
                  <span className={styles.plusMinus} aria-hidden="true" />
                </summary>
                <div className={styles.sectionBody}>
                  <p>{t("careIntro")}</p>
                  <ul className={styles.list}>
                    {careTips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </details>

              <details className={styles.section}>
                <summary className={styles.summary}>
                  {t("shipping")}
                  <span className={styles.plusMinus} aria-hidden="true" />
                </summary>
                <div className={styles.sectionBody}>
                  <p>{t("shippingText")}</p>
                  <p>{t("exchangeText")}</p>
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>

      {product.related.length > 0 && (
        <section className={styles.related} aria-labelledby="tambien-te-puede-gustar">
          <p className={styles.eyebrow}>{t("relatedEyebrow")}</p>
          <h2 id="tambien-te-puede-gustar" className={styles.relatedTitle}>
            {t("relatedTitle")}
          </h2>
          <ul className={styles.relatedGrid}>
            {product.related.map((item) => (
              <li key={item.slug} className={styles.relatedItem}>
                <ProductCard product={item} sizes={RELATED_SIZES} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
