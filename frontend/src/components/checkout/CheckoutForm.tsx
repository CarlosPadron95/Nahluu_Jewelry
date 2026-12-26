"use client";

// Formulario de la página de pago: contacto y dirección de envío.
//
//   CONTACTO
//   Email
//   DIRECCIÓN DE ENVÍO
//   País o región            [España (Canarias) ▾]
//   Nombre y apellidos
//   Dirección
//   Piso, puerta… (opcional)
//   Código postal   Ciudad
//   Provincia o región (opcional)
//   Teléfono (opcional)
//   [ CONTINUAR AL PAGO ]
//
// Los errores se comprueban aquí (validateCheckoutForm) y otra vez en Django.
// Cada campo con error se marca con aria-invalid y su mensaje va debajo.
import { useTranslations } from "next-intl";
import { useId, type FormEvent, type ReactNode } from "react";

import type { CheckoutFormData } from "@/lib/checkout-api";
import type { Destination } from "@/lib/types";

import styles from "./CheckoutForm.module.css";

export type CheckoutField = keyof CheckoutFormData;

// Mensaje de error de cada campo (clave de los textos de «checkout»)
export type FieldErrors = Partial<Record<CheckoutField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Los mismos que en Django (backend/apps/orders/serializers.py)
const PHONE_PATTERN = /^[0-9+()\-. ]{6,30}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9 -]{2,20}$/;

const REQUIRED: CheckoutField[] = [
  "email",
  "destination",
  "name",
  "address_line1",
  "postal_code",
  "city",
];

/** Comprueba el formulario. Devuelve los errores (vacío si todo está bien). */
export function validateCheckoutForm(data: CheckoutFormData): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of REQUIRED) {
    if (!data[field].trim()) errors[field] = "errorRequired";
  }
  if (!errors.email && !EMAIL_PATTERN.test(data.email.trim())) errors.email = "errorEmail";
  if (data.phone.trim() && !PHONE_PATTERN.test(data.phone.trim())) errors.phone = "errorPhone";
  if (!errors.postal_code && !POSTAL_CODE_PATTERN.test(data.postal_code.trim())) {
    errors.postal_code = "errorPostalCode";
  }
  return errors;
}

type Props = {
  data: CheckoutFormData;
  errors: FieldErrors;
  destinations: Destination[];
  // Aviso junto al país (por ejemplo, «Por tu código postal, lo enviamos a Canarias»)
  destinationNotice: string | null;
  submitting: boolean;
  onChange: (field: CheckoutField, value: string) => void;
  onSubmit: () => void;
};

export default function CheckoutForm({
  data,
  errors,
  destinations,
  destinationNotice,
  submitting,
  onChange,
  onSubmit,
}: Props) {
  const t = useTranslations("checkout");
  const id = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  /** Un campo de texto con su etiqueta, su ayuda y su error. */
  function field(
    name: CheckoutField,
    label: string,
    options: { type?: string; autoComplete?: string; hint?: string; inputMode?: "tel" } = {},
  ) {
    const inputId = `${id}-${name}`;
    const errorKey = errors[name];
    const describedBy = [
      options.hint ? `${inputId}-ayuda` : null,
      errorKey ? `${inputId}-error` : null,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <Field
        inputId={inputId}
        label={label}
        hint={options.hint}
        error={errorKey ? t(errorKey) : undefined}
      >
        <input
          id={inputId}
          name={name}
          type={options.type ?? "text"}
          className={styles.input}
          value={data[name]}
          autoComplete={options.autoComplete}
          inputMode={options.inputMode}
          aria-invalid={errorKey ? true : undefined}
          aria-describedby={describedBy || undefined}
          onChange={(event) => onChange(name, event.target.value)}
        />
      </Field>
    );
  }

  const destinationId = `${id}-destination`;

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{t("contactTitle")}</legend>
        {field("email", t("email"), { type: "email", autoComplete: "email", hint: t("emailHint") })}
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{t("shippingTitle")}</legend>

        <Field
          inputId={destinationId}
          label={t("destination")}
          hint={destinationNotice ?? undefined}
          error={errors.destination ? t(errors.destination) : undefined}
        >
          <select
            id={destinationId}
            name="destination"
            className={styles.input}
            value={data.destination}
            aria-invalid={errors.destination ? true : undefined}
            aria-describedby={
              [
                destinationNotice ? `${destinationId}-ayuda` : null,
                errors.destination ? `${destinationId}-error` : null,
              ]
                .filter(Boolean)
                .join(" ") || undefined
            }
            onChange={(event) => onChange("destination", event.target.value)}
          >
            <option value="">{t("destinationPlaceholder")}</option>
            {destinations.map((destination) => (
              <option key={destination.code} value={destination.code}>
                {destination.name}
              </option>
            ))}
          </select>
        </Field>

        {field("name", t("name"), { autoComplete: "name" })}
        {field("address_line1", t("addressLine1"), { autoComplete: "address-line1" })}
        {field("address_line2", t("addressLine2"), { autoComplete: "address-line2" })}
        <div className={styles.row}>
          {field("postal_code", t("postalCode"), { autoComplete: "postal-code" })}
          {field("city", t("city"), { autoComplete: "address-level2" })}
        </div>
        {field("region", t("region"), { autoComplete: "address-level1" })}
        {field("phone", t("phone"), {
          type: "tel",
          autoComplete: "tel",
          inputMode: "tel",
          hint: t("phoneHint"),
        })}
      </fieldset>

      <button type="submit" className={styles.submit} disabled={submitting}>
        {submitting ? t("preparing") : t("continue")}
      </button>
    </form>
  );
}

/** Etiqueta + campo + ayuda + error. */
function Field({
  inputId,
  label,
  hint,
  error,
  children,
}: {
  inputId: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${inputId}-ayuda`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
