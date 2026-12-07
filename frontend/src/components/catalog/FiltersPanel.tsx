"use client";

// Barra «Ordenar por · Filtros» de la tienda en móvil y tablet (idea de Tiffany).
//
// Los dos botones abren el mismo panel, que entra desde la derecha con la página
// borrosa detrás (como el menú, que entra desde la izquierda). Dentro:
//   - Ordenar por: Destacadas, Novedades, Precio...
//   - Categoría: Todo, Collares, Pendientes...
//   - Botón «Ver 24 piezas» para volver a las piezas.
//
// Cada opción es un enlace normal: al tocarla, cambia la dirección y el panel se cierra.
//
// Accesibilidad (igual que el menú):
// - Al abrirse, el foco va a «Cerrar»; al cerrarse, vuelve al botón que lo abrió.
// - El tabulador no se escapa del panel, y Escape lo cierra.
// - Mientras está abierto, la página de detrás no hace scroll.
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";

import { CheckIcon, ChevronIcon, CloseIcon, FiltersIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { keepFocusInside } from "@/lib/focus-trap";

import styles from "./FiltersPanel.module.css";
import type { ViewOption } from "./options";

// A partir de este ancho se usa la barra de PC: si el panel estaba abierto, se cierra
const PC_MEDIA_QUERY = "(min-width: 900px)";

type Props = {
  sortOptions: ViewOption[];
  categoryOptions: ViewOption[];
  // Piezas con lo elegido ahora (null si la API no ha respondido)
  total: number | null;
};

export default function FiltersPanel({ sortOptions, categoryOptions, total }: Props) {
  const t = useTranslations("catalog");
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  // El botón que abrió el panel (para devolverle el foco al cerrar)
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();
  const titleId = useId();

  // ¿Hay alguna categoría elegida (que no sea «Todo»)?
  const hasCategory = categoryOptions.some((option) => option.active && option.key !== "all");

  function open(event: MouseEvent<HTMLButtonElement>) {
    openerRef.current = event.currentTarget;
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
    openerRef.current?.focus();
  }

  // Al tocar una opción (un enlace), el panel se cierra y se ven las piezas
  function closeOnLinkClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("a")) {
      setIsOpen(false);
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        openerRef.current?.focus();
      }
      if (event.key === "Tab") {
        keepFocusInside(event, panelRef.current);
      }
    }

    // Si la pantalla se hace ancha (tablet girada), este panel desaparece: lo cerramos
    const pcQuery = window.matchMedia(PC_MEDIA_QUERY);
    function onScreenChange(event: MediaQueryListEvent) {
      if (event.matches) setIsOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    pcQuery.addEventListener("change", onScreenChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      pcQuery.removeEventListener("change", onScreenChange);
    };
  }, [isOpen]);

  return (
    <div className={styles.wrapper}>
      {/* Barra con los dos botones, entre dos líneas finas */}
      <div className={styles.bar}>
        <button
          type="button"
          className={styles.barButton}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={open}
        >
          {t("sortLabel")}
          <ChevronIcon />
        </button>
        <span className={styles.barDivider} aria-hidden="true" />
        <button
          type="button"
          className={styles.barButton}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={open}
        >
          <FiltersIcon />
          {t("filtersButton")}
          {/* Un puntito dorado si hay una categoría elegida */}
          {hasCategory && <span className={styles.dot} aria-hidden="true" />}
        </button>
      </div>

      {/* Capa borrosa: tocarla cierra el panel */}
      <div className={styles.overlay} data-open={isOpen} onClick={close} aria-hidden="true" />

      <div
        ref={panelRef}
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.panel}
        data-open={isOpen}
        inert={!isOpen}
        onClick={closeOnLinkClick}
      >
        <div className={styles.panelTop}>
          <h2 id={titleId} className={styles.panelTitle}>
            {t("filtersTitle")}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeButton}
            aria-label={t("close")}
            onClick={close}
          >
            <CloseIcon />
          </button>
        </div>

        <div className={styles.panelBody}>
          <OptionGroup title={t("sortLabel")} options={sortOptions} />
          {categoryOptions.length > 1 && (
            <OptionGroup title={t("categoryGroup")} options={categoryOptions} />
          )}
        </div>

        <div className={styles.panelBottom}>
          <button type="button" className={styles.showButton} onClick={close}>
            {t("showResults", { count: total ?? 0 })}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Un grupo de opciones con su título: «Ordenar por» o «Categoría». */
function OptionGroup({ title, options }: { title: string; options: ViewOption[] }) {
  return (
    <section className={styles.group}>
      <h3 className={styles.groupTitle}>{title}</h3>
      <ul className={styles.options}>
        {options.map((option) => (
          <li key={option.key}>
            <Link
              href={option.href}
              scroll={false}
              className={styles.option}
              aria-current={option.active ? "true" : undefined}
            >
              <span>{option.label}</span>
              {option.active && <CheckIcon size={16} />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
