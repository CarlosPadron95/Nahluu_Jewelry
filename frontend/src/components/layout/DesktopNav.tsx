"use client";

// Menú principal de PC: Tienda ▾ · Colecciones ▾ · Nuestra historia · Cuidados
//
// «Tienda» y «Colecciones» abren un panel a lo ancho de la pantalla.
// Se abre al pasar el ratón o al pulsar (también con teclado: Intro o espacio)
// y se cierra al salir con el ratón, con la tecla Escape o al elegir un enlace.
import { useTranslations } from "next-intl";
import Image from "next/image";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type MouseEvent,
} from "react";

import { ChevronDownIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";

import styles from "./DesktopNav.module.css";
import type { NavCard, NavData } from "./nav-data";

type PanelName = "shop" | "collections";

// Pequeña espera antes de cerrar: evita que el panel parpadee
// si el ratón sale un instante al moverse hacia él
const CLOSE_DELAY_MS = 150;

export default function DesktopNav({ data }: { data: NavData }) {
  const t = useTranslations("nav");
  const [openPanel, setOpenPanel] = useState<PanelName | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shopId = useId();
  const collectionsId = useId();

  function cancelClose() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  // Se abrió al pasar el ratón (y no con un clic)
  const openedByHover = useRef(false);

  function openOnHover(panel: PanelName) {
    cancelClose();
    if (openPanel !== panel) {
      openedByHover.current = true;
      setOpenPanel(panel);
    }
  }

  function closeSoon() {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpenPanel(null), CLOSE_DELAY_MS);
  }

  function toggle(panel: PanelName) {
    cancelClose();
    // Si el ratón ya lo abrió, el clic lo deja abierto (si no, se cerraría
    // justo cuando la persona quería abrirlo). Un segundo clic lo cierra.
    if (openPanel === panel && !openedByHover.current) {
      setOpenPanel(null);
    } else {
      openedByHover.current = false;
      setOpenPanel(panel);
    }
  }

  // Al pulsar un enlace del panel, el panel se cierra
  function closeOnLinkClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("a")) {
      setOpenPanel(null);
    }
  }

  // Si el foco del teclado sale del menú, se cierra
  function closeOnFocusOut(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setOpenPanel(null);
    }
  }

  // Tecla Escape: cierra el panel y devuelve el foco a su botón
  useEffect(() => {
    if (!openPanel) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        const button = document.querySelector<HTMLButtonElement>(
          `[data-panel-toggle="${openPanel}"]`,
        );
        setOpenPanel(null);
        button?.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [openPanel]);

  return (
    <nav className={styles.nav} aria-label={t("label")} onBlur={closeOnFocusOut}>
      <ul className={styles.list}>
        {/* --- Tienda --- */}
        <li onMouseEnter={() => openOnHover("shop")} onMouseLeave={closeSoon}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={openPanel === "shop"}
            aria-controls={shopId}
            data-panel-toggle="shop"
            onClick={() => toggle("shop")}
          >
            {t("shop")}
            <ChevronDownIcon className={styles.chevron} />
          </button>

          <div
            id={shopId}
            className={styles.panel}
            hidden={openPanel !== "shop"}
            onClick={closeOnLinkClick}
          >
            <div className={styles.panelInner}>
              <div>
                <p className={styles.eyebrow}>{t("categories")}</p>
                <ul className={styles.bigLinks}>
                  {data.categories.map((category) => (
                    <li key={category.slug}>
                      <Link
                        href={{
                          pathname: "/tienda/[category]",
                          params: { category: category.slug },
                        }}
                      >
                        {category.name}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/tienda">{t("viewAll")}</Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className={styles.eyebrow}>{t("discover")}</p>
                <ul className={styles.smallLinks}>
                  <li>
                    <Link href={{ pathname: "/tienda", query: { sort: "newest" } }}>
                      {t("newArrivals")}
                    </Link>
                  </li>
                  <li>
                    <Link href={{ pathname: "/tienda", query: { featured: "true" } }}>
                      {t("featured")}
                    </Link>
                  </li>
                </ul>
              </div>

              {data.categoryCards.map((card) => (
                <PanelCard
                  key={card.slug}
                  card={card}
                  href={{ pathname: "/tienda/[category]", params: { category: card.slug } }}
                />
              ))}
            </div>
          </div>
        </li>

        {/* --- Colecciones --- */}
        <li onMouseEnter={() => openOnHover("collections")} onMouseLeave={closeSoon}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={openPanel === "collections"}
            aria-controls={collectionsId}
            data-panel-toggle="collections"
            onClick={() => toggle("collections")}
          >
            {t("collections")}
            <ChevronDownIcon className={styles.chevron} />
          </button>

          <div
            id={collectionsId}
            className={styles.panel}
            hidden={openPanel !== "collections"}
            onClick={closeOnLinkClick}
          >
            <div className={styles.panelInner}>
              <div>
                <p className={styles.eyebrow}>{t("collections")}</p>
                <ul className={styles.bigLinks}>
                  {data.collections.map((collection) => (
                    <li key={collection.slug}>
                      <Link
                        href={{
                          pathname: "/colecciones/[slug]",
                          params: { slug: collection.slug },
                        }}
                      >
                        {collection.name}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/colecciones">{t("viewAllCollections")}</Link>
                  </li>
                </ul>
              </div>

              {/* Columna vacía para que las fotos queden alineadas con las de «Tienda» */}
              <div />

              {data.collectionCards.map((card) => (
                <PanelCard
                  key={card.slug}
                  card={card}
                  href={{ pathname: "/colecciones/[slug]", params: { slug: card.slug } }}
                />
              ))}
            </div>
          </div>
        </li>

        <li>
          <Link href="/nuestra-historia" className={styles.link}>
            {t("ourStory")}
          </Link>
        </li>
        <li>
          <Link href="/cuidados" className={styles.link}>
            {t("care")}
          </Link>
        </li>
      </ul>
    </nav>
  );
}

type PanelCardProps = {
  card: NavCard;
  href: ComponentProps<typeof Link>["href"];
};

/** Tarjeta con foto del panel: «Collares →» */
function PanelCard({ card, href }: PanelCardProps) {
  return (
    <Link href={href} className={styles.card}>
      <span className={styles.cardMedia}>
        <Image
          src={card.image.url}
          alt={card.image.alt}
          fill
          sizes="(min-width: 1200px) 280px, 22vw"
          className={styles.cardImage}
        />
      </span>
      <span className={styles.cardCaption}>
        {card.name} <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}
