"use client";

// Página de pago: /es/pagar · /en/checkout
//
// Dos pasos en la misma página:
//   1. Datos: el cliente rellena el contacto y la dirección. Al elegir el país,
//      el resumen de la derecha calcula el envío y el total (lo dice la API).
//   2. Pago: «Continuar al pago» crea el pedido en Django (que reserva las piezas)
//      y aparece el formulario de pago de Stripe. Con «Cambiar» se vuelve al paso 1:
//      se cierra ese pago y las piezas reservadas vuelven a la tienda.
//
// Al pagar, Stripe lleva al cliente a /es/pedido (ver OrderConfirmation.tsx).
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { useCart } from "@/components/cart/cart-context";
import CartNotices from "@/components/cart/CartNotices";
import { useCheckedCart } from "@/components/cart/use-checked-cart";
import { Link } from "@/i18n/navigation";
import {
  cancelCheckout,
  createCheckout,
  sessionIdFromClientSecret,
  type CheckoutErrorCode,
  type CheckoutFormData,
} from "@/lib/checkout-api";
import { isSpainDestination, spainDestinationForPostalCode } from "@/lib/spain-destinations";
import type { Destination } from "@/lib/types";
import { useHydrated } from "@/lib/use-hydrated";

import CheckoutForm, {
  validateCheckoutForm,
  type CheckoutField,
  type FieldErrors,
} from "./CheckoutForm";
import CheckoutSummary from "./CheckoutSummary";
import styles from "./CheckoutView.module.css";
import StripePayment from "./StripePayment";

const EMPTY_FORM: CheckoutFormData = {
  email: "",
  name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  postal_code: "",
  city: "",
  region: "",
  destination: "",
};

// Mensaje de cada campo cuando Django dice que no vale
const SERVER_FIELD_ERRORS: Partial<Record<CheckoutField, string>> = {
  email: "errorEmail",
  phone: "errorPhone",
  postal_code: "errorPostalCode",
};

// Mensaje general de cada problema al crear el pago
const PROBLEM_MESSAGES: Record<CheckoutErrorCode, string> = {
  invalid_data: "errorInvalid",
  empty_cart: "errorCartChanged",
  cart_changed: "errorCartChanged",
  shipping_unavailable: "errorShipping",
  postal_code_mismatch: "errorPostalMismatch",
  too_many_attempts: "errorTooMany",
  unavailable: "errorUnavailable",
};

type Payment = { clientSecret: string; orderNumber: string };

export default function CheckoutView({ destinations }: { destinations: Destination[] }) {
  const t = useTranslations("checkout");
  const tCart = useTranslations("cart");
  const locale = useLocale();
  const hydrated = useHydrated();
  const { items } = useCart();

  const [form, setForm] = useState<CheckoutFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [destinationNotice, setDestinationNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ code: CheckoutErrorCode; destination?: string } | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [payment, setPayment] = useState<Payment | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // true cuando hay que llevar el foco al primer campo con error
  const focusFirstErrorRef = useRef(false);

  // La cesta comprobada, con el envío al destino elegido.
  // Durante el pago se deja de comprobar: el pedido ya está hecho.
  const { state, notices, retry } = useCheckedCart(
    hydrated && !payment,
    form.destination || undefined,
  );

  useEffect(() => {
    if (focusFirstErrorRef.current) {
      focusFirstErrorRef.current = false;
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [errors]);

  function destinationName(code: string): string {
    return destinations.find((destination) => destination.code === code)?.name ?? code;
  }

  function change(field: CheckoutField, value: string) {
    const next = { ...form, [field]: value };

    // España: si el código postal es de otra parte (Canarias, Baleares...),
    // el destino se cambia solo y se avisa
    let notice = field === "destination" ? null : destinationNotice;
    if (
      (field === "postal_code" || field === "destination") &&
      isSpainDestination(next.destination)
    ) {
      const expected = spainDestinationForPostalCode(next.postal_code);
      const isAvailable = destinations.some((destination) => destination.code === expected);
      if (expected && expected !== next.destination && isAvailable) {
        next.destination = expected;
        notice = t("destinationChanged", { destination: destinationName(expected) });
      }
    }

    setForm(next);
    setDestinationNotice(notice);
    if (errors[field]) {
      setErrors((current) => {
        const rest = { ...current };
        delete rest[field];
        return rest;
      });
    }
  }

  async function submit() {
    setProblem(null);
    const found = validateCheckoutForm(form);
    if (Object.keys(found).length > 0) {
      focusFirstErrorRef.current = true;
      setErrors(found);
      setProblem({ code: "invalid_data" });
      return;
    }

    setSubmitting(true);
    const cleanForm = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value.trim()]),
    ) as CheckoutFormData;
    const result = await createCheckout(items, cleanForm, locale);
    setSubmitting(false);

    if (result.ok) {
      setPayment({ clientSecret: result.clientSecret, orderNumber: result.orderNumber });
      titleRef.current?.focus();
      window.scrollTo({ top: 0 });
      return;
    }

    if (result.code === "postal_code_mismatch" && result.expectedDestination) {
      const expected = result.expectedDestination;
      setForm((current) => ({ ...current, destination: expected }));
      setProblem({ code: result.code, destination: destinationName(expected) });
      return;
    }
    if (result.code === "invalid_data") {
      const serverErrors: FieldErrors = {};
      for (const field of result.fields ?? []) {
        if (field in EMPTY_FORM) {
          const name = field as CheckoutField;
          serverErrors[name] = SERVER_FIELD_ERRORS[name] ?? "errorRequired";
        }
      }
      focusFirstErrorRef.current = true;
      setErrors(serverErrors);
    }
    setProblem({ code: result.code });
  }

  /** «Cambiar»: se cierra el pago y se vuelve a los datos (las piezas vuelven a la tienda). */
  async function changeDetails() {
    if (payment) {
      await cancelCheckout(sessionIdFromClientSecret(payment.clientSecret), locale);
    }
    setPayment(null);
  }

  const isEmpty = hydrated && items.length === 0 && !payment;

  return (
    <div className={styles.page}>
      <h1 ref={titleRef} className={styles.title} tabIndex={-1}>
        {isEmpty ? tCart("empty") : t("title")}
      </h1>

      {isEmpty && (
        <div className={styles.empty}>
          <p className={styles.emptyText}>{tCart("emptyText")}</p>
          <Link href="/tienda" className={styles.button}>
            {tCart("goToShop")}
          </Link>
        </div>
      )}

      {!isEmpty && state.status === "error" && !payment && (
        <div className={styles.empty}>
          <p className={styles.emptyText}>{tCart("error")}</p>
          <button type="button" className={styles.button} onClick={retry}>
            {tCart("retry")}
          </button>
        </div>
      )}

      {!isEmpty && (!hydrated || state.status === "loading") && (
        <div className={styles.loading} aria-busy="true">
          <p className="sr-only">{tCart("loading")}</p>
        </div>
      )}

      {!isEmpty && hydrated && state.status === "ready" && (
        <div className={styles.layout}>
          <div className={styles.main}>
            <CartNotices notices={notices} className={styles.notices} />

            {payment ? (
              <section aria-labelledby="paso-pago" className={styles.paymentStep}>
                <h2 id="paso-pago" className={styles.stepTitle}>
                  {t("paymentTitle")}
                </h2>
                <div className={styles.shipTo}>
                  <div>
                    <p className={styles.shipToLabel}>{t("shipTo")}</p>
                    <p className={styles.shipToText}>
                      {form.name} · {form.address_line1}
                      {form.address_line2 && `, ${form.address_line2}`} · {form.postal_code}{" "}
                      {form.city} · {destinationName(form.destination)}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={styles.changeButton}
                    aria-label={t("changeLabel")}
                    onClick={changeDetails}
                  >
                    {t("change")}
                  </button>
                </div>
                <StripePayment clientSecret={payment.clientSecret} />
                <p className={styles.secureNote}>{t("secureNote")}</p>
              </section>
            ) : (
              <>
                {problem && (
                  <div className={styles.problem} role="alert">
                    <p>
                      {t(PROBLEM_MESSAGES[problem.code], {
                        destination: problem.destination ?? "",
                      })}
                    </p>
                    {(problem.code === "cart_changed" || problem.code === "empty_cart") && (
                      <Link href="/cesta" className={styles.problemLink}>
                        {t("reviewCart")}
                      </Link>
                    )}
                  </div>
                )}
                <CheckoutForm
                  data={form}
                  errors={errors}
                  destinations={destinations}
                  destinationNotice={destinationNotice}
                  submitting={submitting}
                  onChange={change}
                  onSubmit={submit}
                />
              </>
            )}
          </div>

          <aside className={styles.side}>
            <CheckoutSummary items={items} checked={state.checked} updating={state.updating} />
          </aside>
        </div>
      )}
    </div>
  );
}
