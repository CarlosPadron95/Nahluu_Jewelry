"use client";

// Formulario de pago de Stripe, dentro de nuestra página.
//
// Stripe lo pinta en un iframe: los datos de la tarjeta van directos a Stripe
// y nunca pasan por nuestra web ni por Django.
// Para cargarlo hace falta la clave PUBLICABLE de Stripe (pk_test_... / pk_live_...)
// en NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY. Es pública por diseño: se puede ver en
// el navegador. La SECRETA va solo en el .env de Django.
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
// "/pure": Stripe.js no se descarga al abrir la página, solo al llegar al pago.
// Así la web no carga nada de Stripe (ni sus cookies) mientras solo se mira.
import type { Stripe } from "@stripe/stripe-js";
import { loadStripe } from "@stripe/stripe-js/pure";
import { useTranslations } from "next-intl";

import styles from "./StripePayment.module.css";

// Stripe.js se carga una sola vez y solo cuando hace falta (al llegar al pago)
let stripePromise: Promise<Stripe | null> | null = null;

function getStripe(): Promise<Stripe | null> | null {
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  if (!publishableKey) return null;
  stripePromise ??= loadStripe(publishableKey);
  return stripePromise;
}

export default function StripePayment({ clientSecret }: { clientSecret: string }) {
  const t = useTranslations("checkout");
  const stripe = getStripe();

  if (!stripe) {
    return (
      <p className={styles.error} role="alert">
        {t("errorUnavailable")}
      </p>
    );
  }

  return (
    <div className={styles.stripe}>
      {/* key: si cambia la sesión de pago, Stripe se vuelve a montar desde cero */}
      <EmbeddedCheckoutProvider key={clientSecret} stripe={stripe} options={{ clientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}
