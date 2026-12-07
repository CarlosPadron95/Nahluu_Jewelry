"use client";

// «Ordenar: Destacadas ⌄» de la barra de filtros en PC.
//
// Al pulsarlo se despliega una lista con los órdenes posibles. Cada opción es
// un enlace normal (cambia la dirección), así que funciona con el botón «atrás».
//
// Se cierra al elegir una opción, con Escape, al pulsar fuera
// o al salir de la lista con el tabulador.
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type FocusEvent } from "react";

import { CheckIcon, ChevronIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";

import type { ViewOption } from "./options";
import styles from "./SortMenu.module.css";

type Props = {
  options: ViewOption[];
};

export default function SortMenu({ options }: Props) {
  const t = useTranslations("catalog");
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const active = options.find((option) => option.active) ?? options[0];

  useEffect(() => {
    if (!isOpen) return;

    // Pulsar en cualquier otro sitio de la página cierra la lista
    function onPointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    // Escape cierra la lista y devuelve el foco al botón
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  // Si el tabulador sale de la lista, se cierra
  function closeWhenFocusLeaves(event: FocusEvent<HTMLDivElement>) {
    if (!wrapperRef.current?.contains(event.relatedTarget as Node | null)) {
      setIsOpen(false);
    }
  }

  return (
    <div ref={wrapperRef} className={styles.sort} onBlur={closeWhenFocusLeaves}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((open) => !open)}
      >
        {t("sortButton", { option: active.label })}
        <ChevronIcon up={isOpen} />
      </button>

      <ul id={listId} className={styles.list} hidden={!isOpen}>
        {options.map((option) => (
          <li key={option.key}>
            {/* scroll={false}: al cambiar el orden, la página no salta arriba del todo */}
            <Link
              href={option.href}
              scroll={false}
              className={styles.link}
              aria-current={option.active ? "true" : undefined}
              onClick={() => setIsOpen(false)}
            >
              <span>{option.label}</span>
              {option.active && <CheckIcon size={14} />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
