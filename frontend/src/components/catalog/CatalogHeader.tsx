// Cabecera de la tienda, de una categoría o de una colección.
//
// - Con foto (las colecciones): banda con la foto a lo ancho, oscurecida abajo,
//   y encima el rótulo «Colección» y el nombre (diseño «Colección v2» de Stitch).
// - Sin foto (la tienda y las categorías): rótulo dorado y título sobre el fondo crema.
//
// Debajo, una frase corta de presentación.
import Image from "next/image";

import type { Photo } from "@/lib/types";

import styles from "./CatalogHeader.module.css";

type Props = {
  eyebrow: string;
  title: string;
  intro?: string;
  image?: Photo | null;
};

export default function CatalogHeader({ eyebrow, title, intro, image }: Props) {
  return (
    // Sin frase debajo, la cabecera deja su propio espacio antes de los filtros
    <header className={intro ? undefined : styles.withoutIntro}>
      {image ? (
        <div className={styles.banner}>
          {/* preload: es lo primero que se ve, así que el navegador la pide enseguida */}
          <Image
            src={image.url}
            alt={image.alt}
            fill
            preload
            sizes="100vw"
            className={styles.bannerImage}
          />
          <div className={styles.bannerShade} aria-hidden="true" />
          <div className={styles.bannerText}>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <h1 className={styles.title}>{title}</h1>
          </div>
        </div>
      ) : (
        <div className={styles.plain}>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <h1 className={styles.title}>{title}</h1>
        </div>
      )}

      {intro && <p className={styles.intro}>{intro}</p>}
    </header>
  );
}
