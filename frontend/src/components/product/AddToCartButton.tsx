"use client";

// Botón para añadir una pieza a la cesta desde la tarjeta.
//
// - variant="button": botón con texto «Añadir al carrito» (PC).
// - variant="icon":   icono de bolsa sobre la foto (móvil y tablet).
//
// Al pulsarlo, la pieza entra en la cesta, el numerito de la bolsa sube,
// se abre la cesta lateral y durante 2 segundos el botón muestra ✓ «Añadida».
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type MouseEvent } from "react";

import { useCart } from "@/components/cart/cart-context";
import { BagIcon, CheckIcon } from "@/components/icons";

// Cuánto tiempo se ve el ✓ después de añadir
const FEEDBACK_MS = 2000;

type Props = {
  slug: string;
  name: string;
  variant: "button" | "icon";
  className?: string;
};

export default function AddToCartButton({ slug, name, variant, className }: Props) {
  const t = useTranslations("product");
  const { addItem, openCart } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Si la tarjeta desaparece antes de los 2 segundos, cancelamos el temporizador
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    addItem(slug);
    // Al cerrar la cesta, el foco vuelve a este botón
    openCart(event.currentTarget);
    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), FEEDBACK_MS);
  }

  return (
    <>
      {variant === "button" ? (
        <button type="button" className={className} data-added={justAdded} onClick={handleClick}>
          {justAdded ? (
            <>
              <CheckIcon size={14} />
              {t("added")}
            </>
          ) : (
            t("addToCart")
          )}
          {/* Para lectores de pantalla: «Añadir al carrito: Collar Marea» */}
          <span className="sr-only">: {name}</span>
        </button>
      ) : (
        <button
          type="button"
          className={className}
          data-added={justAdded}
          aria-label={t("addToCartNamed", { name })}
          onClick={handleClick}
        >
          {justAdded ? <CheckIcon size={18} /> : <BagIcon size={18} />}
        </button>
      )}

      {/* Aviso que leen los lectores de pantalla al añadir (no se ve) */}
      <span className="sr-only" role="status">
        {justAdded ? t("addedAnnouncement", { name }) : ""}
      </span>
    </>
  );
}
