"use client";

// Lo que comparten la galería de la ficha y la pantalla completa:
// una fila de fotos que se desliza con el dedo (scroll-snap de CSS)
// y que también se mueve con las flechas o las miniaturas.
import { useCallback, useRef, useState } from "react";

export function usePhotoSlider(total: number, startAt = 0) {
  // La fila de fotos (el elemento que hace scroll de lado)
  const trackRef = useRef<HTMLDivElement>(null);
  // Qué foto se está viendo (0 = la primera)
  const [index, setIndex] = useState(startAt);

  /** Al deslizar con el dedo, miramos qué foto ha quedado delante. */
  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    // Sin ancho (por ejemplo, oculta) no se puede calcular
    if (!track || track.clientWidth === 0) return;
    const visible = Math.round(track.scrollLeft / track.clientWidth);
    setIndex(Math.min(Math.max(visible, 0), total - 1));
  }, [total]);

  /**
   * Ir a una foto. Después de la última vuelve a la primera (y al revés).
   * smooth = con animación; si no, salta directamente (al abrir la pantalla completa).
   */
  const goTo = useCallback(
    (newIndex: number, smooth = true) => {
      const target = (newIndex + total) % total;
      setIndex(target);
      const track = trackRef.current;
      // scrollTo no existe en algunos entornos (como los tests): entonces solo cambia el número
      track?.scrollTo?.({
        left: target * track.clientWidth,
        behavior: smooth ? "smooth" : "instant",
      });
    },
    [total],
  );

  return { trackRef, index, handleScroll, goTo };
}
