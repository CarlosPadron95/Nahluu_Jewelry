// Una opción de la barra de filtros o del menú de ordenar:
// el texto que se ve, adónde lleva y si es la que está elegida ahora.
import type { CatalogHref } from "@/lib/catalog-params";

export type ViewOption = {
  key: string;
  label: string;
  href: CatalogHref;
  active: boolean;
};
