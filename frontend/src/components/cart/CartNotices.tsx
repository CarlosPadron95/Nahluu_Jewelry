"use client";

// Avisos de la cesta cuando la API ha cambiado algo:
//   «Collar Marea» se ha agotado y la hemos quitado de tu cesta.
//   Hemos ajustado las unidades de «Pendientes Brisa» a las que quedan.
//
// role="status": los lectores de pantalla leen el aviso en cuanto aparece.
// La caja existe siempre (aunque esté vacía) para que el aviso se anuncie bien.
import { useTranslations } from "next-intl";

import styles from "./CartNotices.module.css";
import type { CartNotice } from "./use-checked-cart";

export default function CartNotices({
  notices,
  className,
}: {
  notices: CartNotice[];
  className?: string;
}) {
  const t = useTranslations("cart");

  return (
    <div role="status" className={className} data-empty={notices.length === 0}>
      {notices.map((notice, index) => (
        <p key={index} className={styles.notice}>
          {notice.kind === "sold_out"
            ? t("soldOutRemoved", { name: notice.name })
            : notice.kind === "reduced"
              ? t("reduced", { name: notice.name })
              : t("unavailableRemoved")}
        </p>
      ))}
    </div>
  );
}
