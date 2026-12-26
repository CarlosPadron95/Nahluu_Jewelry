"use client";

// Página a la que vuelve Stripe después de pagar: /es/pedido?session_id=cs_...
//
// Pregunta a Django cómo ha ido el pago (Django se lo pregunta a Stripe) y enseña:
//   pagado         «¡Gracias por tu compra!» con el número de pedido, y vacía la cesta
//   procesando     el pedido está hecho, pero el banco aún no ha confirmado el pago
//   sin terminar   no se ha cobrado nada: «Volver al pago»
//   caducado       se acabó el tiempo: «Ir a la cesta»
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Link, useRouter } from "@/i18n/navigation";
import { clearCart } from "@/lib/cart-store";
import { cancelCheckout, getCheckoutStatus } from "@/lib/checkout-api";
import { formatPrice } from "@/lib/money";
import type { CheckoutStatus } from "@/lib/types";

import styles from "./OrderConfirmation.module.css";

type Result =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "paid" | "processing" | "open" | "expired"; status: CheckoutStatus };

/** Qué hay que enseñar según lo que dice la API. */
function resultFor(status: CheckoutStatus | null): Result {
  if (!status) return { kind: "error" };
  if (status.status === "complete") {
    return { kind: status.order.status === "paid" ? "paid" : "processing", status };
  }
  return { kind: status.status === "open" ? "open" : "expired", status };
}

export default function OrderConfirmation() {
  const t = useTranslations("order");
  const locale = useLocale();
  const router = useRouter();
  const sessionId = useSearchParams().get("session_id");
  const [result, setResult] = useState<Result>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    // Sin session_id en la dirección no hay nada que comprobar
    const request = sessionId ? getCheckoutStatus(sessionId, locale) : Promise.resolve(null);
    request.then((status) => {
      if (cancelled) return;
      const next = resultFor(status);
      // Pedido hecho: lo que había en la cesta ya está en el pedido
      if (next.kind === "paid" || next.kind === "processing") clearCart();
      setResult(next);
    });
    return () => {
      cancelled = true;
    };
  }, [sessionId, locale]);

  /** «Volver al pago»: se cierra la sesión a medias y se vuelve a la página de pago. */
  async function retry() {
    if (sessionId) await cancelCheckout(sessionId, locale);
    router.push("/pagar");
  }

  if (result.kind === "loading") {
    return (
      <div className={styles.page} aria-busy="true">
        <p className={styles.text}>{t("loading")}</p>
      </div>
    );
  }

  if (result.kind === "error") {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>{t("errorTitle")}</h1>
        <p className={styles.text}>{t("errorText")}</p>
      </div>
    );
  }

  const { order } = result.status;
  const total = formatPrice(order.total_cents, locale);

  if (result.kind === "paid" || result.kind === "processing") {
    const isPaid = result.kind === "paid";
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>{isPaid ? t("paidTitle") : t("processingTitle")}</h1>
        <p className={styles.text}>
          {isPaid
            ? t.rich("paidText", { total, strong: (chunks) => <strong>{chunks}</strong> })
            : t("processingText", { number: order.number })}
        </p>
        <p className={styles.orderNumber}>{order.number}</p>
        <p className={styles.text}>{t("paidKeep")}</p>
        <Link href="/tienda" className={styles.button}>
          {t("continueShopping")}
        </Link>
      </div>
    );
  }

  if (result.kind === "open") {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>{t("openTitle")}</h1>
        <p className={styles.text}>{t("openText")}</p>
        <button type="button" className={styles.button} onClick={retry}>
          {t("retry")}
        </button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t("expiredTitle")}</h1>
      <p className={styles.text}>{t("expiredText")}</p>
      <Link href="/cesta" className={styles.button}>
        {t("goToCart")}
      </Link>
    </div>
  );
}
