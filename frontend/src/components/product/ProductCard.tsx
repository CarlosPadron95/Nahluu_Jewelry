// Tarjeta de una pieza: foto, nombre, precio y botón para añadir a la cesta.
// Se usa en la portada y, más adelante, en la tienda y las colecciones.
//
//   PC:    foto (al pasar el ratón, la 2.ª foto) · nombre · precio · [AÑADIR AL CARRITO]
//   Móvil: foto con el icono de bolsa arriba a la derecha · nombre · precio
//
// Etiqueta arriba a la izquierda (solo una): Agotado > Últimas unidades > Nuevo.
//
// Es un componente de servidor: solo los botones de añadir funcionan en el navegador.
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/money";
import type { ProductCard as ProductCardData } from "@/lib/types";

import AddToCartButton from "./AddToCartButton";
import styles from "./ProductCard.module.css";

// Ancho de la foto en cada pantalla (para que el navegador baje el tamaño justo).
// Por defecto: 2 columnas en móvil, 3 en tablet y unas 200 px en PC.
const DEFAULT_SIZES = "(min-width: 900px) 220px, (min-width: 600px) 33vw, 50vw";

type Props = {
  product: ProductCardData;
  sizes?: string;
};

type LabelKey = "soldOut" | "lowStock" | "new";

export default function ProductCard({ product, sizes = DEFAULT_SIZES }: Props) {
  const t = useTranslations("product");
  const locale = useLocale();
  const href = { pathname: "/producto/[slug]", params: { slug: product.slug } } as const;
  const label = getLabel(product);

  return (
    <article className={styles.card} data-sold-out={product.is_sold_out}>
      <div className={styles.media}>
        {/* La foto también lleva a la ficha. Los lectores de pantalla y el tabulador
            se la saltan, porque el nombre de debajo ya es el mismo enlace. */}
        <Link href={href} className={styles.imageLink} tabIndex={-1} aria-hidden="true">
          {product.image && (
            <Image
              src={product.image.url}
              alt={product.image.alt || product.name}
              fill
              sizes={sizes}
              className={styles.image}
            />
          )}
          {product.hover_image && (
            <Image
              src={product.hover_image.url}
              alt=""
              fill
              sizes={sizes}
              className={styles.hoverImage}
            />
          )}
        </Link>

        {label && (
          <span className={styles.label} data-label={label}>
            {t(label)}
          </span>
        )}

        {/* Móvil y tablet: icono de bolsa sobre la foto */}
        {!product.is_sold_out && (
          <AddToCartButton
            slug={product.slug}
            name={product.name}
            variant="icon"
            className={styles.iconButton}
          />
        )}
      </div>

      <h3 className={styles.name}>
        <Link href={href}>{product.name}</Link>
      </h3>
      <p className={styles.price}>{formatPrice(product.price_cents, locale, product.currency)}</p>

      {/* PC: botón con texto (si está agotada, desactivado) */}
      {product.is_sold_out ? (
        <button type="button" className={styles.addButton} disabled>
          {t("soldOut")}
        </button>
      ) : (
        <AddToCartButton
          slug={product.slug}
          name={product.name}
          variant="button"
          className={styles.addButton}
        />
      )}
    </article>
  );
}

/** La etiqueta que se ve sobre la foto (o ninguna). */
function getLabel(product: ProductCardData): LabelKey | null {
  if (product.is_sold_out) return "soldOut";
  if (product.is_low_stock) return "lowStock";
  if (product.is_new) return "new";
  return null;
}
