"use client";

// Menú principal de la tienda (PC y móvil), inspirado en Bulgari.
//
// - «☰ Menú» abre un panel blanco que entra despacio desde la izquierda
//   y, al cerrarse, sale por el mismo lado.
// - Detrás del panel, la página (cabecera incluida) se queda borrosa.
// - Tienda y Colecciones se despliegan con + / −. Solo uno abierto a la vez.
//
// Detalles de accesibilidad:
// - Al abrirse, el foco pasa a «Cerrar»; al cerrarse, vuelve a «Menú».
// - El tabulador no se escapa del panel mientras está abierto.
// - Se cierra con Escape, con «Cerrar», tocando la zona borrosa o eligiendo un enlace.
// - Mientras está abierto, la página de detrás no hace scroll.
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { CloseIcon, MenuIcon, PlusMinusIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";

import LanguageSwitcher from "./LanguageSwitcher";
import styles from "./MainMenu.module.css";
import type { NavData } from "./nav-data";

type Props = {
  data: NavData;
};

// Los dos apartados que se despliegan
type Section = "shop" | "collections";

export default function MainMenu({ data }: Props) {
  const t = useTranslations();
  const [isOpen, setIsOpen] = useState(false);
  const [openSection, setOpenSection] = useState<Section | null>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const shopId = useId();
  const collectionsId = useId();

  function open() {
    // Cada vez que se abre, los desplegables empiezan cerrados
    setOpenSection(null);
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
    openButtonRef.current?.focus();
  }

  // Abre un apartado (y cierra el otro). Si ya estaba abierto, lo cierra.
  function toggleSection(section: Section) {
    setOpenSection((current) => (current === section ? null : section));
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
        className={styles.topButton}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={open}
      >
        <MenuIcon />
        <span className={styles.topButtonLabel}>{t("header.menu")}</span>
      </button>

      {/* Capa borrosa sobre toda la página: tocarla cierra el menú */}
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
        {/* «✕ Cerrar» queda justo encima de donde estaba «☰ Menú» */}
        <div className={styles.panelTop}>
          <button ref={closeButtonRef} type="button" className={styles.topButton} onClick={close}>
            <CloseIcon />
            <span className={styles.topButtonLabel}>{t("header.close")}</span>
          </button>
        </div>

        <nav aria-label={t("nav.label")}>
          <ul className={styles.mainList}>
            <MenuSection
              id={shopId}
              title={t("nav.shop")}
              isOpen={openSection === "shop"}
              onToggle={() => toggleSection("shop")}
            >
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
                <Link href={{ pathname: "/tienda", query: { featured: "true" } }}>
                  {t("nav.featured")}
                </Link>
              </li>
              <li>
                <Link href="/tienda">{t("nav.viewAll")}</Link>
              </li>
            </MenuSection>

            <MenuSection
              id={collectionsId}
              title={t("nav.collections")}
              isOpen={openSection === "collections"}
              onToggle={() => toggleSection("collections")}
            >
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
            </MenuSection>

            <li className={styles.mainItem}>
              <Link href="/nuestra-historia" className={styles.mainLink}>
                {t("nav.ourStory")}
              </Link>
            </li>
            <li className={styles.mainItem}>
              <Link href="/cuidados" className={styles.mainLink}>
                {t("nav.care")}
              </Link>
            </li>
          </ul>
        </nav>

        {/* Idioma al final del panel: solo en el móvil (en tablet y PC está en la cabecera) */}
        <div className={styles.panelBottom}>
          <LanguageSwitcher variant="long" />
        </div>
      </div>
    </>
  );
}

type MenuSectionProps = {
  id: string;
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/** Apartado desplegable: «Tienda +». Al abrirse, el + pasa a −. */
function MenuSection({ id, title, isOpen, onToggle, children }: MenuSectionProps) {
  return (
    <li className={styles.mainItem}>
      {/* Toda la fila (palabra y símbolo) es un solo botón */}
      <button
        type="button"
        className={styles.sectionButton}
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={onToggle}
      >
        <span>{title}</span>
        <PlusMinusIcon minus={isOpen} />
      </button>

      <div id={id} className={styles.sectionBody} data-open={isOpen} inert={!isOpen}>
        <ul className={styles.subLinks}>{children}</ul>
      </div>
    </li>
  );
}

/** Si el tabulador llega al final del panel, vuelve al principio (y al revés). */
function keepFocusInside(event: KeyboardEvent, container: HTMLElement | null) {
  if (!container) return;
  const focusable = Array.from(
    container.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
  ).filter(isReachable);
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

/** Un enlace o botón se puede usar si no está en un desplegable cerrado ni oculto con CSS. */
function isReachable(element: HTMLElement) {
  if (element.closest("[inert]")) return false;
  // checkVisibility() sabe si algo está oculto (por ejemplo, el idioma en PC).
  // Los navegadores antiguos no lo tienen: entonces damos el elemento por visible.
  return typeof element.checkVisibility === "function" ? element.checkVisibility() : true;
}
