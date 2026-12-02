"use client";

// Menú del móvil: el botón ☰ abre un panel desde la izquierda.
//
// Detalles de accesibilidad:
// - Al abrirse, el foco pasa al botón de cerrar; al cerrarse, vuelve al ☰.
// - El tabulador no se escapa del panel mientras está abierto.
// - Se cierra con Escape, tocando fuera o eligiendo un enlace.
// - Mientras está abierto, la página de detrás no se mueve.
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";

import { CloseIcon, MenuIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";

import LanguageSwitcher from "./LanguageSwitcher";
import styles from "./MobileMenu.module.css";
import type { NavData } from "./nav-data";

type Props = {
  data: NavData;
  instagramUrl: string;
};

export default function MobileMenu({ data, instagramUrl }: Props) {
  const t = useTranslations();
  const [isOpen, setIsOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  function close() {
    setIsOpen(false);
    openButtonRef.current?.focus();
  }

  // Al tocar un enlace del menú, se cierra
  function closeOnLinkClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("a")) {
      setIsOpen(false);
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    // La página de detrás deja de hacer scroll
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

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
        className={styles.openButton}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(true)}
      >
        <MenuIcon />
        <span className="sr-only">{t("header.openMenu")}</span>
      </button>

      {/* Fondo oscuro detrás del panel: tocarlo cierra el menú */}
      <div className={styles.overlay} data-open={isOpen} onClick={close} aria-hidden="true" />

      <div
        ref={panelRef}
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-label={t("header.menu")}
        className={styles.panel}
        data-open={isOpen}
        // inert: cerrado, el panel no se puede usar ni con teclado ni con lector de pantalla
        inert={!isOpen}
        onClick={closeOnLinkClick}
      >
        <div className={styles.panelHeader}>
          <span className={styles.panelTitle}>{t("header.menu")}</span>
          <button ref={closeButtonRef} type="button" className={styles.closeButton} onClick={close}>
            <CloseIcon />
            <span className="sr-only">{t("header.closeMenu")}</span>
          </button>
        </div>

        <nav aria-label={t("nav.label")} className={styles.sections}>
          <section>
            <p className={styles.eyebrow}>{t("nav.shop")}</p>
            <ul className={styles.bigLinks}>
              {data.categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={{ pathname: "/tienda/[category]", params: { category: category.slug } }}
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={{ pathname: "/tienda", query: { sort: "newest" } }}>
                  {t("nav.newArrivals")}
                </Link>
              </li>
              <li>
                <Link href="/tienda">{t("nav.viewAll")}</Link>
              </li>
            </ul>
          </section>

          {data.collections.length > 0 && (
            <section>
              <p className={styles.eyebrow}>{t("nav.collections")}</p>
              <ul className={styles.bigLinks}>
                {data.collections.map((collection) => (
                  <li key={collection.slug}>
                    <Link
                      href={{ pathname: "/colecciones/[slug]", params: { slug: collection.slug } }}
                    >
                      {collection.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/colecciones">{t("nav.viewAllCollections")}</Link>
                </li>
              </ul>
            </section>
          )}

          <ul className={styles.smallLinks}>
            <li>
              <Link href="/nuestra-historia">{t("nav.ourStory")}</Link>
            </li>
            <li>
              <Link href="/cuidados">{t("nav.care")}</Link>
            </li>
            <li>
              <Link href="/contacto">{t("footer.contact")}</Link>
            </li>
          </ul>
        </nav>

        <div className={styles.panelFooter}>
          <LanguageSwitcher variant="long" />
          {instagramUrl && (
            <a href={instagramUrl} target="_blank" rel="noopener noreferrer">
              {t("footer.instagram")}
            </a>
          )}
        </div>
      </div>
    </>
  );
}

/** Si el tabulador llega al final del panel, vuelve al principio (y al revés). */
function keepFocusInside(event: KeyboardEvent, container: HTMLElement | null) {
  if (!container) return;
  const focusable = container.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
  if (focusable.length === 0) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
