"use client";

// Buscador de la cabecera (inspirado en Embrell).
//
// Al pulsar la lupa, baja desde arriba un panel blanco que tapa la cabecera:
//   [ Buscar en Nahluu            🔍 ]          ✕
//   [foto]        [foto]        [foto]
//   Ver todo      Collares      Pendientes
// y la página de detrás se ve borrosa (como con el menú).
//
// Escribir y pulsar Enter lleva a la página de resultados (/buscar?q=...).
// Se cierra con la ✕, pulsando fuera del panel o con Escape.
//
// Accesibilidad (igual que el menú):
// - Al abrirse, el foco va a la caja de búsqueda; al cerrarse, vuelve a la lupa.
// - El tabulador no se escapa del panel, y mientras está abierto la página no hace scroll.
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { CloseIcon, SearchIcon } from "@/components/icons";
import SearchForm from "@/components/search/SearchForm";
import SearchShortcuts from "@/components/search/SearchShortcuts";
import type { SearchShortcuts as SearchShortcutsData } from "@/lib/catalog";
import { keepFocusInside } from "@/lib/focus-trap";

import styles from "./SearchPanel.module.css";

type Props = {
  shortcuts: SearchShortcutsData;
  // Estilo del botón de la lupa (lo pone la cabecera, igual que el resto de iconos)
  buttonClassName?: string;
};

export default function SearchPanel({ shortcuts, buttonClassName }: Props) {
  const t = useTranslations("search");
  const tHeader = useTranslations("header");
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  /** Cierra el panel. returnFocus: devolver el foco a la lupa (no al ir a otra página). */
  function close(returnFocus = true) {
    setIsOpen(false);
    if (returnFocus) openButtonRef.current?.focus();
  }

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Ya se puede escribir sin pulsar en la caja
    inputRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        openButtonRef.current?.focus();
      }
      if (event.key === "Tab") {
        keepFocusInside(event, panelRef.current);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={openButtonRef}
        type="button"
        className={buttonClassName}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(true)}
      >
        <SearchIcon />
        {/* Solo se ve la lupa; el texto es para los lectores de pantalla */}
        <span className="sr-only">{tHeader("search")}</span>
      </button>

      {/* Capa borrosa: pulsarla cierra el panel */}
      <div
        className={styles.overlay}
        data-open={isOpen}
        onClick={() => close()}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-label={t("panelLabel")}
        className={styles.panel}
        data-open={isOpen}
        inert={!isOpen}
      >
        <div className={styles.inner}>
          <div className={styles.top}>
            <SearchForm
              inputRef={inputRef}
              className={styles.form}
              // Al buscar se va a otra página: el foco no vuelve a la lupa
              onSearch={() => close(false)}
            />
            <button
              type="button"
              className={styles.closeButton}
              aria-label={t("close")}
              onClick={() => close()}
            >
              <CloseIcon size={25} />
            </button>
          </div>

          <SearchShortcuts data={shortcuts} onNavigate={() => close(false)} />
        </div>
      </div>
    </>
  );
}
