"use client";

// Una pieza dentro de la cesta (cesta lateral y página de la cesta).
//
//   [foto]  Collar Marea                91 €
//           2 × 45,50 €
//           [ −  2  + ]   Quitar
//           No quedan más unidades      (solo si se ha llegado al máximo)
//
// «Quitar» no quita la pieza a la primera: pregunta antes, por si se pulsó sin querer.
//
//   [foto]  Collar Marea                91 €
//           ¿Quitar esta pieza de tu cesta?
//           [ SÍ, QUITAR ]   Cancelar
//
// La foto y el nombre llevan a la ficha de la pieza.
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Link } from "@/i18n/navigation";
import { MAX_QUANTITY_PER_ITEM } from "@/lib/cart-store";
import type { CartViewLine } from "@/lib/cart-view";
import { formatPrice } from "@/lib/money";

import styles from "./CartLineItem.module.css";

type Props = {
  line: CartViewLine;
  onChangeQuantity: (quantity: number) => void;
  // Se llama al confirmar «Sí, quitar»
  onRemove: () => void;
  // "large" en la página de la cesta: foto y textos más grandes en PC
  size?: "small" | "large";
};

export default function CartLineItem({ line, onChangeQuantity, onRemove, size = "small" }: Props) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const href = { pathname: "/producto/[slug]", params: { slug: line.slug } } as const;

  // true mientras se ve la pregunta «¿Quitar esta pieza de tu cesta?»
  const [confirming, setConfirming] = useState(false);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const removeButtonRef = useRef<HTMLButtonElement>(null);
  // true si al cancelar hay que devolver el foco a «Quitar»
  const returnFocusRef = useRef(false);

  useEffect(() => {
    if (confirming) {
      // Al aparecer la pregunta, el foco va a ella para que el lector de pantalla la lea
      questionRef.current?.focus();
    } else if (returnFocusRef.current) {
      returnFocusRef.current = false;
      removeButtonRef.current?.focus();
    }
  }, [confirming]);

  function askToRemove() {
    setConfirming(true);
  }

  function cancelRemove() {
    returnFocusRef.current = true;
    setConfirming(false);
  }

  // Escape dentro de la pregunta solo la cancela.
  // (La cesta lateral no se cierra: ignora el Escape que llega desde [data-confirm].)
  function onConfirmKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") cancelRemove();
  }

  return (
    <li className={styles.line} data-size={size}>
      {/* La foto lleva a la ficha; el tabulador y los lectores de pantalla
          se la saltan porque el nombre es el mismo enlace */}
      <Link href={href} className={styles.photo} tabIndex={-1} aria-hidden="true">
        {line.image && (
          <Image
            src={line.image.url}
            alt=""
            fill
            sizes={size === "large" ? "(min-width: 900px) 128px, 88px" : "88px"}
            className={styles.image}
          />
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

        {confirming ? (
          <div className={styles.confirm} data-confirm onKeyDown={onConfirmKeyDown}>
            <p ref={questionRef} className={styles.question} tabIndex={-1}>
              {t("removeQuestion")}
            </p>
            <div className={styles.confirmButtons}>
              <button
                type="button"
                className={styles.confirmButton}
                aria-label={t("removeConfirmNamed", { name: line.name })}
                onClick={onRemove}
              >
                {t("removeConfirm")}
              </button>
              <button
                type="button"
                className={styles.textButton}
                aria-label={t("removeCancelNamed", { name: line.name })}
                onClick={cancelRemove}
              >
                {t("removeCancel")}
              </button>
            </div>
          </div>
        ) : (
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
              ref={removeButtonRef}
              type="button"
              className={styles.textButton}
              aria-label={t("removeNamed", { name: line.name })}
              onClick={askToRemove}
            >
              {t("remove")}
            </button>
          </div>
        )}

        {line.limit && !confirming && (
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
