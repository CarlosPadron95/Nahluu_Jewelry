"use client";

// Página de la cesta: /es/cesta · /en/bag
//
// En PC, las piezas a la izquierda y el resumen a la derecha:
//
//   Tu cesta (3)
//   [foto] Collar Marea        91 €   │  RESUMEN
//          [ − 2 + ]  Quitar          │  Te faltan 4,50 € para el envío gratis…
//   [foto] Pendientes Brisa    20 €   │  ▓▓▓▓▓▓▓▓▓▓▓▓░░
//          [ − 1 + ]  Quitar          │  Subtotal              111 €
//                                     │  Impuestos incluidos…
//                                     │  [ FINALIZAR COMPRA ]
//                                     │  [ SEGUIR COMPRANDO ]
//
// En el móvil, el resumen va debajo de las piezas.
// Vacía: «Tu cesta está vacía», «Ir a la tienda» y debajo 4 piezas destacadas.
//
// La cesta está guardada en el navegador: mientras la página arranca no se sabe
// qué hay dentro, así que se ve una cesta gris (y no «vacía» por error).
import { useLocale, useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import { buildCartView } from "@/lib/cart-view";
import { formatPrice } from "@/lib/money";
import { useHydrated } from "@/lib/use-hydrated";

import { useCart } from "./cart-context";
import CartLineItem from "./CartLineItem";
import CartLineSkeleton from "./CartLineSkeleton";
import CartNotices from "./CartNotices";
import styles from "./CartPageView.module.css";
import FreeShippingBar from "./FreeShippingBar";
import { useCheckedCart } from "./use-checked-cart";

type Props = {
  // Fila de piezas destacadas para la cesta vacía (la prepara el servidor)
  featured: ReactNode;
};

export default function CartPageView({ featured }: Props) {
  const t = useTranslations("cart");
  const tPage = useTranslations("cartPage");
  const locale = useLocale();
  const hydrated = useHydrated();
  const { items, count, setQuantity, removeItem } = useCart();
  const { state, notices, retry } = useCheckedCart(hydrated);
  const titleRef = useRef<HTMLHeadingElement>(null);

  function remove(slug: string) {
    removeItem(slug);
    // El botón «Quitar» desaparece con la pieza: el foco pasa al título
    titleRef.current?.focus();
  }

  const isEmpty = hydrated && state.status === "empty";
  const view = state.status === "ready" ? buildCartView(items, state.checked) : null;

  return (
    <div className={styles.page}>
      <h1 ref={titleRef} className={styles.title} tabIndex={-1}>
        {isEmpty ? t("empty") : tPage("title")}
        {hydrated && count > 0 && <span className={styles.count}> ({count})</span>}
      </h1>

      <CartNotices notices={notices} className={styles.notices} />

      {isEmpty && (
        <>
          <div className={styles.empty}>
            <p className={styles.emptyText}>{t("emptyText")}</p>
            <Link href="/tienda" className={styles.primaryButton}>
              {t("goToShop")}
            </Link>
          </div>
          {featured}
        </>
      )}

      {state.status === "error" && (
        <div className={styles.empty}>
          <p className={styles.emptyText}>{t("error")}</p>
          <button type="button" className={styles.secondaryButton} onClick={retry}>
            {t("retry")}
          </button>
        </div>
      )}

      {(!hydrated || state.status === "loading") && (
        <div className={styles.layout} aria-busy="true">
          <p className="sr-only">{t("loading")}</p>
          <ul className={styles.lines}>
            <CartLineSkeleton size="large" />
            <CartLineSkeleton size="large" />
          </ul>
        </div>
      )}

      {hydrated && view && state.status === "ready" && (
        <div className={styles.layout}>
          <ul className={styles.lines} aria-busy={state.updating}>
            {view.lines.map((line) => (
              <CartLineItem
                key={line.slug}
                line={line}
                size="large"
                onChangeQuantity={(quantity) => setQuantity(line.slug, quantity)}
                onRemove={() => remove(line.slug)}
              />
            ))}
            {/* Piezas recién añadidas que la API aún no ha comprobado */}
            {Array.from({ length: view.pendingCount }, (_, index) => (
              <CartLineSkeleton key={`pendiente-${index}`} size="large" />
            ))}
          </ul>

          <section className={styles.summary} aria-labelledby="resumen-cesta">
            <h2 id="resumen-cesta" className={styles.summaryTitle}>
              {tPage("summary")}
            </h2>
            <FreeShippingBar
              remainingCents={view.freeShipping.remainingCents}
              progress={view.freeShipping.progress}
            />
            <p className={styles.subtotal}>
              <span>{t("subtotal")}</span>
              <span>{formatPrice(view.subtotalCents, locale)}</span>
            </p>
            <p className={styles.note}>{t("checkoutNote")}</p>
            <Link href="/pagar" className={styles.primaryButton}>
              {t("checkout")}
            </Link>
            <Link href="/tienda" className={styles.secondaryButton}>
              {tPage("continueShopping")}
            </Link>
          </section>
        </div>
      )}
    </div>
  );
}
