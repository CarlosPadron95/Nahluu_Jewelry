// Datos que la cabecera (servidor) pasa a los menús (navegador).
// Son datos sencillos: así React puede enviarlos del servidor al navegador.
import type { Photo } from "@/lib/types";

export type NavLinkItem = {
  slug: string;
  name: string;
};

// Tarjeta con foto del menú desplegable (por ejemplo, «Collares →»)
export type NavCard = NavLinkItem & {
  image: Photo;
};

export type NavData = {
  categories: NavLinkItem[];
  categoryCards: NavCard[];
  collections: NavLinkItem[];
  collectionCards: NavCard[];
};
