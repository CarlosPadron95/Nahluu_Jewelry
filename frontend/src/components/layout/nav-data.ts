// Datos que la cabecera (servidor) pasa al menú (navegador).
// Son datos sencillos: así React puede enviarlos del servidor al navegador.

export type NavLinkItem = {
  slug: string;
  name: string;
};

export type NavData = {
  categories: NavLinkItem[];
  collections: NavLinkItem[];
};
