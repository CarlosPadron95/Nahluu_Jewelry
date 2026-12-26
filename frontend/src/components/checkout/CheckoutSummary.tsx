"use client";

// Resumen del pedido en la página de pago.
//
//   TU PEDIDO
//   [foto] Collar Marea           91 €
//          Cantidad: 2
//   Subtotal                      91 €
//   Envío                         1 €     (o «Gratis», o «Elige el país»)
//   Total                         92 €
//   Impuestos incluidos.
//   Plazo de entrega: 1–2 días laborables
//   ⚠ Es posible que tengas que pagar impuestos de aduana al recibir el paquete.
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

import type { CartItem } from "@/lib/cart-store";
import { buildCartView } from "@/lib/cart-view";
import { formatPrice } from "@/lib/money";
import type { CheckedCart } from "@/lib/types";

import styles from "./CheckoutSummary.module.css";

type Props = {
  items: CartItem[];
  checked: CheckedCart;
  // true mientras se comprueba un cambio (los importes se ven un poco más suaves)
  updating: boolean;
};

export default function CheckoutSummary({ items, checked, updating }: Props) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const view = buildCartView(items, checked);
  const shipping = checked.shipping;

  // El envío y el total solo se conocen con un destino al que se envía
  const shippingCents = shipping?.available ? shipping.price_cents : null;
  const totalCents = shippingCents === null ? null : view.subtotalCents + shippingCents;

  return (
    <section className={styles.summary} aria-labelledby="resumen-pago" aria-busy={updating}>
      <h2 id="resumen-pago" className={styles.title}>
        {t("summaryTitle")}
      </h2>

      <ul className={styles.lines}>
        {view.lines.map((line) => (
          <li key={line.slug} className={styles.line}>
            <span className={styles.photo}>
              {line.image && (
                <Image src={line.image.url} alt="" fill sizes="56px" className={styles.image} />
              )}
            </span>
            <span className={styles.info}>
              <span className={styles.name}>{line.name}</span>
              <span className={styles.quantity}>{t("quantity", { quantity: line.quantity })}</span>
            </span>
            <span className={styles.price}>{formatPrice(line.lineTotalCents, locale)}</span>
          </li>
        ))}
      </ul>

      <dl className={styles.totals}>
        <div className={styles.row}>
          <dt>{t("subtotal")}</dt>
          <dd>{formatPrice(view.subtotalCents, locale)}</dd>
        </div>
        <div className={styles.row}>
          <dt>{t("shipping")}</dt>
          <dd>
            {shippingCents === null
              ? t("shippingPending")
              : shippingCents === 0
                ? t("shippingFree")
                : formatPrice(shippingCents, locale)}
          </dd>
        </div>
        {totalCents !== null && (
          <div className={`${styles.row} ${styles.total}`}>
            <dt>{t("total")}</dt>
            <dd>{formatPrice(totalCents, locale)}</dd>
          </div>
        )}
      </dl>

      <p className={styles.note}>{t("taxesIncluded")}</p>
      {shipping?.available && shipping.delivery_estimate && (
        <p className={styles.note}>
          {t("deliveryEstimate", { estimate: shipping.delivery_estimate })}
        </p>
      )}
      {shipping?.available && shipping.customs_notice && (
        <p className={styles.customs}>{t("customsNotice")}</p>
      )}
    </section>
  );
}
