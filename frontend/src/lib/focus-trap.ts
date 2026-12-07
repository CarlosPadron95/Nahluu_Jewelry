// Ayudas para los paneles que se abren encima de la página (menú, filtros...).
//
// Mientras un panel está abierto, el tabulador no puede salir de él:
// al llegar al último enlace vuelve al primero (y al revés con Mayús + Tab).

/** Si el tabulador llega al final del panel, vuelve al principio (y al revés). */
export function keepFocusInside(event: KeyboardEvent, container: HTMLElement | null) {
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
export function isReachable(element: HTMLElement) {
  if (element.closest("[inert]")) return false;
  // checkVisibility() sabe si algo está oculto (por ejemplo, el idioma en PC).
  // Los navegadores antiguos no lo tienen: entonces damos el elemento por visible.
  return typeof element.checkVisibility === "function" ? element.checkVisibility() : true;
}
