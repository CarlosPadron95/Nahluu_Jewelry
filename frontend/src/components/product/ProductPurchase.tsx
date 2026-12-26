"use client";

// Compra en la ficha: cantidad (− 1 +), «Añadir al carrito» y avisos de stock.
// Al añadir, se abre la cesta lateral con la pieza dentro.
//
// En el móvil, además, una barra fija abajo con el precio y «Añadir al carrito»
// (cómoda para el pulgar). Solo aparece cuando el botón grande no se ve,
// para no tener dos botones iguales en pantalla a la vez.
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";

import { useCart } from "@/components/cart/cart-context";
import { CheckIcon } from "@/components/icons";
import { MAX_QUANTITY_PER_ITEM } from "@/lib/cart-store";

import styles from "./ProductPurchase.module.css";

// Cuánto tiempo se ve «✓ Añadida»
const FEEDBACK_MS = 2000;

type Props = {
  slug: string;
  name: string;
  // Precio ya escrito para mostrar: «45,50 €»
  price: string;
  isSoldOut: boolean;
  isLowStock: boolean;
};

export default function ProductPurchase({ slug, name, price, isSoldOut, isLowStock }: Props) {
  const t = useTranslations("productPage");
  const tProduct = useTranslations("product");
  const { addItem, openCart } = useCart();

  const [quantity, setQuantity] = useState(1);
  // Cuántas se acaban de añadir (para el «✓ Añadida» y el aviso). null = nada todavía.
  const [justAdded, setJustAdded] = useState<number | null>(null);
  // ¿Se ve la barra fija del móvil?
  const [showBar, setShowBar] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mainButtonRef = useRef<HTMLButtonElement>(null);
  const quantityLabelId = useId();

  // Si la página se cierra antes de los 2 segundos, cancelamos el temporizador
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Mientras esta ficha está en pantalla, una marca en <body> para dejar sitio a la
  // barra fija al final de la página (ver globals.css). Al salir de la ficha se
  // quita: Next.js guarda la ficha escondida para volver rápido, pero React
  // limpia sus efectos al esconderla, así que la marca no se queda puesta.
  useEffect(() => {
    if (isSoldOut) return;
    document.body.setAttribute("data-barra-compra", "");
    return () => document.body.removeAttribute("data-barra-compra");
  }, [isSoldOut]);

  // La barra fija aparece cuando el botón grande no está en pantalla
  useEffect(() => {
    const button = mainButtonRef.current;
    if (!button || isSoldOut) return;

    const observer = new IntersectionObserver(([entry]) => {
      setShowBar(!entry.isIntersecting);
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, [isSoldOut]);

  function addToBag(event: MouseEvent<HTMLButtonElement>) {
    addItem(slug, quantity);
    // Se abre la cesta lateral; al cerrarla, el foco vuelve a este botón
    openCart(event.currentTarget);
    setJustAdded(quantity);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(null), FEEDBACK_MS);
  }

  // Texto del botón: «Añadir al carrito», «✓ Añadida» o «Agotado»
  const buttonContent = isSoldOut ? (
    tProduct("soldOut")
  ) : justAdded !== null ? (
    <>
      <CheckIcon size={14} />
      {tProduct("added")}
    </>
  ) : (
    tProduct("addToCart")
  );

  return (
    <div className={styles.purchase}>
      {!isSoldOut && (
        <div className={styles.quantity}>
          <span id={quantityLabelId} className={styles.quantityLabel}>
            {t("quantity")}
          </span>
          <div className={styles.stepper} role="group" aria-labelledby={quantityLabelId}>
            <button
              type="button"
              className={styles.stepButton}
              aria-label={t("decrease")}
              disabled={quantity <= 1}
              onClick={() => setQuantity((current) => current - 1)}
            >
              −
            </button>
            {/* aria-live: al cambiar la cantidad, el lector de pantalla dice el número nuevo */}
            <output className={styles.stepValue} aria-live="polite">
              {quantity}
            </output>
            <button
              type="button"
              className={styles.stepButton}
              aria-label={t("increase")}
              disabled={quantity >= MAX_QUANTITY_PER_ITEM}
              onClick={() => setQuantity((current) => current + 1)}
            >
              +
            </button>
          </div>
        </div>
      )}

      <button
        ref={mainButtonRef}
        type="button"
        className={styles.addButton}
        data-added={justAdded !== null}
        disabled={isSoldOut}
        onClick={addToBag}
      >
        {buttonContent}
      </button>

      {isSoldOut && <p className={styles.soldOutNote}>{t("soldOutNote")}</p>}
      {isLowStock && !isSoldOut && <p className={styles.note}>{t("lowStockNote")}</p>}

      {/* Aviso que leen los lectores de pantalla al añadir (no se ve) */}
      <span className="sr-only" role="status">
        {justAdded !== null ? t("addedAnnouncement", { count: justAdded, name }) : ""}
      </span>

      {/* Barra fija del móvil (en PC no se ve nunca) */}
      {!isSoldOut && (
        <div
          className={styles.bar}
          data-visible={showBar}
          role="region"
          aria-label={t("buyBar", { name })}
          // Escondida: ni se ve ni se puede usar con el tabulador
          inert={!showBar}
        >
          <p className={styles.barPrice}>{price}</p>
          <button
            type="button"
            className={styles.barButton}
            data-added={justAdded !== null}
            onClick={addToBag}
          >
            {buttonContent}
          </button>
        </div>
      )}
    </div>
  );
}
