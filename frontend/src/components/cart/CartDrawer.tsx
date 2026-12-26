"use client";

// Cesta lateral: entra desde la derecha con la página borrosa detrás
// (como el menú, que entra desde la izquierda).
//
// Se abre al pulsar la bolsa de la cabecera y al añadir una pieza.
//
//   CESTA (3)                               ✕
//   [avisos, si la API ha quitado o ajustado algo]
//   Te faltan 14,50 € para el envío gratis en Europa
//   ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░
//   [foto] Collar Marea                  91 €
//          2 × 45,50 €
//          [ − 2 + ]  Quitar
//   ...
//   Subtotal                         136,50 €
//   Impuestos incluidos. Verás el precio del envío antes de pagar.
//   [         FINALIZAR COMPRA         ]
//   [            VER CESTA             ]
//
// Accesibilidad (igual que el menú):
// - Al abrirse, el foco va a «Cerrar»; al cerrarse, vuelve al botón que la abrió.
// - El tabulador no se escapa de la cesta, Escape la cierra y la página no hace scroll.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, type MouseEvent } from "react";

import { CloseIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { buildCartView } from "@/lib/cart-view";
import { keepFocusInside } from "@/lib/focus-trap";
import { formatPrice } from "@/lib/money";

import { CART_DRAWER_ID, useCart } from "./cart-context";
import styles from "./CartDrawer.module.css";
import CartLineItem from "./CartLineItem";
import CartLineSkeleton from "./CartLineSkeleton";
import CartNotices from "./CartNotices";
import FreeShippingBar from "./FreeShippingBar";
import { useCheckedCart } from "./use-checked-cart";

export default function CartDrawer() {
  const t = useTranslations("cart");
  const locale = useLocale();
  const { items, count, isOpen, closeCart, setQuantity, removeItem } = useCart();
  const { state, notices, retry } = useCheckedCart(isOpen);

  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      // Escape cierra la cesta, salvo dentro de la pregunta «¿Quitar esta pieza…?»:
      // ahí solo cancela la pregunta (ver CartLineItem.tsx)
      if (event.key === "Escape" && !(event.target as HTMLElement).closest("[data-confirm]")) {
        closeCart();
      }
      if (event.key === "Tab") keepFocusInside(event, panelRef.current);
    }

    // true = «fase de captura»: escuchamos la tecla antes que React. Así, cuando llega
    // un Escape desde la pregunta de «Quitar», la pregunta aún está en la página
    // y podemos ver que viene de ahí.
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [isOpen, closeCart]);

  // Al pulsar un enlace (una pieza, «Ver cesta», «Ir a la tienda»), la cesta se cierra
  function closeOnLinkClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("a")) {
      closeCart({ returnFocus: false });
    }
  }

  function remove(slug: string) {
    removeItem(slug);
    // El botón «Quitar» desaparece con la pieza: el foco pasa al título de la cesta
    titleRef.current?.focus();
  }

  const view = state.status === "ready" ? buildCartView(items, state.checked) : null;

  return (
    <>
      {/* Capa borrosa: pulsarla cierra la cesta */}
      <div
        className={styles.overlay}
        data-open={isOpen}
        onClick={() => closeCart()}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        id={CART_DRAWER_ID}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.panel}
        data-open={isOpen}
        inert={!isOpen}
        onClick={closeOnLinkClick}
      >
        <div className={styles.top}>
          <h2 ref={titleRef} id={titleId} className={styles.title} tabIndex={-1}>
            {t("title")}
            {count > 0 && <span className={styles.count}> ({count})</span>}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeButton}
            aria-label={t("close")}
            onClick={() => closeCart()}
          >
            <CloseIcon />
          </button>
        </div>

        <CartNotices notices={notices} className={styles.notices} />

        {state.status === "empty" && (
          <div className={styles.message}>
            <p className={styles.messageTitle}>{t("empty")}</p>
            <p className={styles.messageText}>{t("emptyText")}</p>
            <Link href="/tienda" className={styles.primaryButton}>
              {t("goToShop")}
            </Link>
          </div>
        )}

        {state.status === "error" && (
          <div className={styles.message}>
            <p className={styles.messageText}>{t("error")}</p>
            <button type="button" className={styles.secondaryButton} onClick={retry}>
              {t("retry")}
            </button>
          </div>
        )}

        {state.status === "loading" && (
          <div className={styles.body} aria-busy="true">
            <p className="sr-only">{t("loading")}</p>
            <ul className={styles.lines}>
              <CartLineSkeleton />
              <CartLineSkeleton />
            </ul>
          </div>
        )}

        {view && state.status === "ready" && (
          <>
            <div className={styles.body}>
              <FreeShippingBar
                remainingCents={view.freeShipping.remainingCents}
                progress={view.freeShipping.progress}
              />
              <ul className={styles.lines} aria-busy={state.updating}>
                {view.lines.map((line) => (
                  <CartLineItem
                    key={line.slug}
                    line={line}
                    onChangeQuantity={(quantity) => setQuantity(line.slug, quantity)}
                    onRemove={() => remove(line.slug)}
                  />
                ))}
                {/* Piezas recién añadidas que la API aún no ha comprobado */}
                {Array.from({ length: view.pendingCount }, (_, index) => (
                  <CartLineSkeleton key={`pendiente-${index}`} />
                ))}
              </ul>
            </div>

            <div className={styles.footer}>
              <p className={styles.subtotal}>
                <span>{t("subtotal")}</span>
                <span>{formatPrice(view.subtotalCents, locale)}</span>
              </p>
              <p className={styles.note}>{t("checkoutNote")}</p>
              <div className={styles.buttons}>
                <Link href="/pagar" className={styles.primaryButton}>
                  {t("checkout")}
                </Link>
                <Link href="/cesta" className={styles.secondaryButton}>
                  {t("viewCart")}
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
