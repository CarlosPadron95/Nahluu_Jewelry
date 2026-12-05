// Fila de confianza: tres ventajas de comprar en Nahluu.
import { useTranslations } from "next-intl";

import styles from "./TrustRow.module.css";

export default function TrustRow() {
  const t = useTranslations("home");
  const items = [t("trustShipping"), t("trustHandmade"), t("trustExchange")];

  return (
    <section className={styles.row} aria-label={t("trustLabel")}>
      <ul className={styles.list}>
        {items.map((text) => (
          <li key={text} className={styles.item}>
            {/* Rombo dorado decorativo */}
            <span className={styles.bullet} aria-hidden="true">
              ◆
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
