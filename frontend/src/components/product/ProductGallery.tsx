"use client";

// Galería de fotos de la ficha (diseño «Detalle de Producto v2» de Stitch).
//
// PC:
//   - Foto grande y miniaturas debajo (pulsar una miniatura cambia la foto).
//   - Lupa: al pasar el ratón por la foto, se amplía justo donde está el ratón.
//   - Pulsar la foto la abre a pantalla completa.
// Móvil:
//   - Las fotos se deslizan con el dedo; los puntitos de debajo dicen cuál se ve.
//   - Tocar una foto la abre a pantalla completa, donde se puede pellizcar para ampliar.
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState, type MouseEvent } from "react";

import { ZoomIcon } from "@/components/icons";
import type { Photo } from "@/lib/types";

import FullscreenGallery from "./FullscreenGallery";
import styles from "./ProductGallery.module.css";
import { usePhotoSlider } from "./use-photo-slider";

// La foto grande ocupa algo más de la mitad de la página en PC y todo el ancho en móvil
const MAIN_SIZES = "(min-width: 1140px) 610px, (min-width: 900px) 55vw, 100vw";

type Props = {
  images: Photo[];
  name: string;
  // Etiqueta de la esquina: «Nuevo», «Últimas unidades» o «Agotado»
  label?: { text: string; kind: "new" | "lowStock" | "soldOut" };
};

export default function ProductGallery({ images, name, label }: Props) {
  const t = useTranslations("productPage");
  const { trackRef, index, handleScroll, goTo } = usePhotoSlider(images.length);
  // ¿Está abierta la pantalla completa? (null = cerrada; un número = la foto con la que se abrió)
  const [fullscreenStart, setFullscreenStart] = useState<number | null>(null);
  // La foto que la abrió (para devolverle el foco al cerrar)
  const openerRef = useRef<HTMLButtonElement | null>(null);

  const total = images.length;

  function openFullscreen(event: MouseEvent<HTMLButtonElement>, position: number) {
    openerRef.current = event.currentTarget;
    setFullscreenStart(position);
  }

  function closeFullscreen(lastIndex: number) {
    setFullscreenStart(null);
    // Al volver, se ve la última foto que se miró a pantalla completa...
    goTo(lastIndex, false);
    // ...y el foco va a esa misma foto. preventScroll: sin esto, el navegador
    // movería la fila de fotos hasta la foto con foco y se perdería la posición.
    const slides = trackRef.current?.querySelectorAll<HTMLButtonElement>(":scope > button");
    (slides?.[lastIndex] ?? openerRef.current)?.focus({ preventScroll: true });
  }

  // Lupa: guardamos dónde está el ratón (en %) para ampliar justo ahí (ver el CSS)
  function moveZoom(event: MouseEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    event.currentTarget.style.setProperty("--zoom-x", `${x}%`);
    event.currentTarget.style.setProperty("--zoom-y", `${y}%`);
  }

  // Sin fotos: solo el hueco de color, del mismo tamaño
  if (total === 0) {
    return (
      <div className={styles.gallery}>
        <div className={styles.empty} />
      </div>
    );
  }

  return (
    <div className={styles.gallery} aria-label={t("gallery", { name })} role="group">
      <div className={styles.main}>
        {/* Fila de fotos: en móvil se desliza con el dedo */}
        <div ref={trackRef} className={styles.track} onScroll={handleScroll}>
          {images.map((image, position) => (
            <button
              key={image.url}
              type="button"
              className={styles.slide}
              aria-label={t("enlarge", { number: position + 1, total })}
              onClick={(event) => openFullscreen(event, position)}
              onMouseMove={moveZoom}
            >
              <Image
                src={image.url}
                alt={image.alt || name}
                fill
                sizes={MAIN_SIZES}
                // La primera foto es lo más importante de la página: se pide enseguida
                preload={position === 0}
                className={styles.image}
              />
            </button>
          ))}
        </div>

        {label && (
          <span className={styles.label} data-label={label.kind}>
            {label.text}
          </span>
        )}

        {/* Icono de lupa (solo decora: la foto entera ya es el botón de ampliar) */}
        <span className={styles.zoomHint} aria-hidden="true">
          <ZoomIcon />
        </span>
      </div>

      {total > 1 && (
        <>
          {/* Móvil: puntitos que dicen qué foto se ve */}
          <div className={styles.dots} aria-hidden="true">
            {images.map((image, position) => (
              <span key={image.url} data-active={position === index} />
            ))}
          </div>

          {/* PC: miniaturas */}
          <ul className={styles.thumbs}>
            {images.map((image, position) => (
              <li key={image.url}>
                <button
                  type="button"
                  className={styles.thumb}
                  aria-label={t("showPhoto", { number: position + 1, total })}
                  aria-current={position === index ? "true" : undefined}
                  onClick={() => goTo(position)}
                >
                  <Image src={image.url} alt="" fill sizes="140px" className={styles.thumbImage} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {fullscreenStart !== null && (
        <FullscreenGallery
          images={images}
          name={name}
          startAt={fullscreenStart}
          onClose={closeFullscreen}
        />
      )}
    </div>
  );
}
