"use client";

// Fotos a pantalla completa (se abre al pulsar una foto de la galería).
//
// - Flechas ← → (en pantalla y con el teclado) para pasar de foto.
// - En el móvil: deslizar con el dedo, y pellizcar para ampliar.
// - Se cierra con «Cerrar» o con Escape, y el foco vuelve a la foto pulsada.
// - Mientras está abierta, el tabulador no sale de aquí y la página de detrás no hace scroll.
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { ArrowIcon, CloseIcon } from "@/components/icons";
import { keepFocusInside } from "@/lib/focus-trap";
import type { Photo } from "@/lib/types";

import styles from "./FullscreenGallery.module.css";
import { usePhotoSlider } from "./use-photo-slider";

type Props = {
  images: Photo[];
  name: string;
  // La foto que se ve al abrir
  startAt: number;
  // Se llama al cerrar, con la última foto que se estaba viendo
  onClose: (lastIndex: number) => void;
};

export default function FullscreenGallery({ images, name, startAt, onClose }: Props) {
  const t = useTranslations("productPage");
  const { trackRef, index, handleScroll, goTo } = usePhotoSlider(images.length, startAt);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const total = images.length;

  // Al abrir: la foto pulsada delante (sin animación), foco en «Cerrar» y sin scroll detrás
  useEffect(() => {
    goTo(startAt, false);
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [goTo, startAt]);

  // Teclado: Escape cierra, ← → cambian de foto, Tab no sale de la pantalla completa
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose(index);
      } else if (event.key === "ArrowLeft") {
        goTo(index - 1);
      } else if (event.key === "ArrowRight") {
        goTo(index + 1);
      } else if (event.key === "Tab") {
        keepFocusInside(event, dialogRef.current);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [index, goTo, onClose]);

  return (
    <div
      ref={dialogRef}
      className={styles.fullscreen}
      role="dialog"
      aria-modal="true"
      aria-label={t("fullscreenLabel", { name })}
    >
      <div className={styles.top}>
        {/* «Foto 2 de 4»: los lectores de pantalla lo leen al cambiar de foto */}
        <p className={styles.counter} aria-live="polite">
          {t("photoOf", { number: index + 1, total })}
        </p>
        <button
          ref={closeButtonRef}
          type="button"
          className={styles.iconButton}
          aria-label={t("close")}
          onClick={() => onClose(index)}
        >
          <CloseIcon size={22} />
        </button>
      </div>

      <div ref={trackRef} className={styles.track} onScroll={handleScroll}>
        {images.map((image, position) => (
          <div key={image.url} className={styles.slide}>
            {/* Marco: deja aire alrededor de la foto en PC */}
            <div className={styles.frame}>
              <Image
                src={image.url}
                alt={image.alt || name}
                fill
                sizes="100vw"
                // Las fotos que no se ven se cargan solo si hace falta
                loading={position === startAt ? "eager" : "lazy"}
                className={styles.image}
              />
            </div>
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <button
            type="button"
            className={`${styles.iconButton} ${styles.previous}`}
            aria-label={t("previous")}
            onClick={() => goTo(index - 1)}
          >
            <ArrowIcon direction="left" />
          </button>
          <button
            type="button"
            className={`${styles.iconButton} ${styles.next}`}
            aria-label={t("next")}
            onClick={() => goTo(index + 1)}
          >
            <ArrowIcon />
          </button>
        </>
      )}
    </div>
  );
}
