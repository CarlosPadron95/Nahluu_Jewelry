"use client";

// Icono de la cesta de la cabecera (en PC y en móvil).
// Si hay piezas, muestra un numerito dorado en la esquina, como en Tiffany.
// Al pulsarlo se abre la cesta lateral (ver CartDrawer.tsx).
import { useTranslations } from "next-intl";

import { BagIcon } from "@/components/icons";

import styles from "./CartButton.module.css";
import { CART_DRAWER_ID, useCart } from "./cart-context";

export default function CartButton() {
  const t = useTranslations("header");
  const { count, isOpen, openCart } = useCart();

  return (
    // El aria-label dice en voz alta "Cesta, 2 piezas" a quien usa lector de pantalla
    <button
      type="button"
      className={styles.cart}
      aria-label={t("cart", { count })}
      aria-expanded={isOpen}
      aria-controls={CART_DRAWER_ID}
      onClick={(event) => openCart(event.currentTarget)}
    >
      <BagIcon size={21} />
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true" data-testid="cart-badge">
          {/* Con muchas piezas mostramos 9+ para que el círculo no se deforme */}
          {count > 9 ? "9+" : count}
        </span>
      )}
    </button>
  );
}
