"use client";

// Las tarjetas del buscador: «Ver todo», «Collares», «Pendientes»...
// Cada una es un enlace con una foto (que sale sola del catálogo) y su nombre debajo.
//
// Se usan en el panel de la lupa y en /buscar cuando todavía no se ha buscado nada.
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { SearchShortcuts as SearchShortcutsData } from "@/lib/catalog";
import type { Photo } from "@/lib/types";

import styles from "./SearchShortcuts.module.css";

// 3 tarjetas en fila: unos 300 px en PC y un tercio del ancho en móvil
const SIZES = "(min-width: 900px) 300px, 30vw";

type Props = {
  data: SearchShortcutsData;
  // Se llama al pulsar una tarjeta (el panel lo usa para cerrarse)
  onNavigate?: () => void;
};

export default function SearchShortcuts({ data, onNavigate }: Props) {
  const t = useTranslations("search");

  return (
    <nav aria-label={t("shortcutsLabel")}>
      <ul className={styles.tiles}>
        <li>
          <Tile href="/tienda" label={t("viewAll")} image={data.allImage} onNavigate={onNavigate} />
        </li>
        {data.categories.map((category) => (
          <li key={category.slug}>
            <Tile
              href={{ pathname: "/tienda/[category]", params: { category: category.slug } }}
              label={category.name}
              image={category.image}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

type TileProps = {
  href: "/tienda" | { pathname: "/tienda/[category]"; params: { category: string } };
  label: string;
  image: Photo | null;
  onNavigate?: () => void;
};

/** Una tarjeta: foto arriba y nombre debajo. */
function Tile({ href, label, image, onNavigate }: TileProps) {
  return (
    <Link href={href} className={styles.tile} onClick={onNavigate}>
      <span className={styles.media}>
        {image && (
          // alt="": el nombre de la tarjeta ya dice adónde lleva
          <Image src={image.url} alt="" fill sizes={SIZES} className={styles.image} />
        )}
      </span>
      <span className={styles.label}>{label}</span>
    </Link>
  );
}
