"use client";

// Una pieza dentro de la cesta (cesta lateral y página de la cesta).
//
//   [foto]  Collar Marea                91 €
//           2 × 45,50 €
//           [ −  2  + ]   Quitar
//           No quedan más unidades      (solo si se ha llegado al máximo)
//
// La foto y el nombre llevan a la ficha de la pieza.
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { MAX_QUANTITY_PER_ITEM } from "@/lib/cart-store";
import type { CartViewLine } from "@/lib/cart-view";
import { formatPrice } from "@/lib/money";

import styles from "./CartLineItem.module.css";

type Props = {
  line: CartViewLine;
  onChangeQuantity: (quantity: number) => void;
  onRemove: () => void;
  // Ancho de la foto (para que el navegador pida el tamaño justo)
  imageSizes?: string;
};

export default function CartLineItem({
  line,
  onChangeQuantity,
  onRemove,
  imageSizes = "88px",
}: Props) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const href = { pathname: "/producto/[slug]", params: { slug: line.slug } } as const;

  return (
    <li className={styles.line}>
      {/* La foto lleva a la ficha; el tabulador y los lectores de pantalla
          se la saltan porque el nombre es el mismo enlace */}
      <Link href={href} className={styles.photo} tabIndex={-1} aria-hidden="true">
        {line.image && (
          <Image src={line.image.url} alt="" fill sizes={imageSizes} className={styles.image} />
        )}
      </Link>

      <div className={styles.info}>
        <div className={styles.top}>
          <Link href={href} className={styles.name}>
            {line.name}
          </Link>
          <span className={styles.total}>{formatPrice(line.lineTotalCents, locale)}</span>
        </div>

        {line.quantity > 1 && (
          <p className={styles.unitPrice}>
            {t("unitPrice", {
              quantity: line.quantity,
              price: formatPrice(line.priceCents, locale),
            })}
          </p>
        )}

        <div className={styles.actions}>
          <div
            className={styles.stepper}
            role="group"
            aria-label={t("quantityLabel", { name: line.name })}
          >
            <button
              type="button"
              className={styles.stepButton}
              aria-label={t("decrease", { name: line.name })}
              disabled={line.quantity <= 1}
              onClick={() => onChangeQuantity(line.quantity - 1)}
            >
              −
            </button>
            <output className={styles.stepValue} aria-live="polite">
              {line.quantity}
            </output>
            <button
              type="button"
              className={styles.stepButton}
              aria-label={t("increase", { name: line.name })}
              disabled={!line.canIncrease}
              onClick={() => onChangeQuantity(line.quantity + 1)}
            >
              +
            </button>
          </div>

          <button
            type="button"
            className={styles.remove}
            aria-label={t("removeNamed", { name: line.name })}
            onClick={onRemove}
          >
            {t("remove")}
          </button>
        </div>

        {line.limit && (
          <p className={styles.limit}>
            {line.limit === "max"
              ? t("maxPerItem", { max: MAX_QUANTITY_PER_ITEM })
              : t("noMoreUnits")}
          </p>
        )}
      </div>
    </li>
  );
}
