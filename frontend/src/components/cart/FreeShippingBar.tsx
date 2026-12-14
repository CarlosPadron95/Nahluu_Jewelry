"use client";

// Barra del envío gratis en la cesta (envío gratis desde 50 €, de momento solo en Europa).
//
//   Te faltan 14,50 € para el envío gratis en Europa
//   ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░
//
// Cuando se llega, la barra se llena y el texto cambia a «✓ Tienes envío gratis en Europa».
import { useLocale, useTranslations } from "next-intl";

import { CheckIcon } from "@/components/icons";
import { formatPrice } from "@/lib/money";

import styles from "./FreeShippingBar.module.css";

type Props = {
  remainingCents: number;
  // De 0 a 1: cuánto se ha llenado
  progress: number;
};

export default function FreeShippingBar({ remainingCents, progress }: Props) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const reached = remainingCents === 0;

  return (
    <div className={styles.freeShipping} data-reached={reached}>
      <p className={styles.text}>
        {reached ? (
          <>
            <CheckIcon size={14} />
            {t("freeShippingReached")}
          </>
        ) : (
          t.rich("freeShippingRemaining", {
            amount: formatPrice(remainingCents, locale),
            strong: (chunks) => <strong className={styles.amount}>{chunks}</strong>,
          })
        )}
      </p>
      {/* La barra es solo visual: el texto ya lo dice todo */}
      <div className={styles.track} aria-hidden="true">
        <span className={styles.fill} style={{ transform: `scaleX(${progress})` }} />
      </div>
    </div>
  );
}
