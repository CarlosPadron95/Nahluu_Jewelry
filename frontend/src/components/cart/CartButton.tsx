"use client";

// Icono de la cesta de la cabecera (en PC y en móvil).
// Si hay piezas, muestra un numerito dorado en la esquina, como en Tiffany.
import { useTranslations } from "next-intl";

import { BagIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";

import { useCartCount } from "./cart-context";
import styles from "./CartButton.module.css";

export default function CartButton() {
  const t = useTranslations("header");
  const count = useCartCount();

  return (
    // El aria-label dice en voz alta "Cesta, 2 piezas" a quien usa lector de pantalla
    <Link href="/cesta" className={styles.cart} aria-label={t("cart", { count })}>
      <BagIcon size={21} />
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true" data-testid="cart-badge">
          {/* Con muchas piezas mostramos 9+ para que el círculo no se deforme */}
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
