import { screen, within } from "@testing-library/react";
import type { ImgHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";

import type { CatalogState } from "@/lib/catalog-params";
import type { Category, ProductCard } from "@/lib/types";
import { renderWithProviders } from "@/test/utils";

import CatalogView from "./CatalogView";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? ""} className={className} />
  ),
}));

const categories: Category[] = [
  { slug: "collares", name: "Collares", product_count: 12 },
  { slug: "pendientes", name: "Pendientes", product_count: 12 },
];

const normal: CatalogState = { sort: "featured", featuredOnly: false, page: 1 };

/** Piezas de prueba: pieza-1, pieza-2... */
function makeProducts(count: number): ProductCard[] {
  return Array.from({ length: count }, (_, index) => ({
    slug: `pieza-${index + 1}`,
    name: `Pieza ${index + 1}`,
    price_cents: 3900,
    currency: "EUR",
    category: { slug: "collares", name: "Collares" },
    collection: null,
    image: null,
    hover_image: null,
    is_new: false,
    is_low_stock: false,
    is_sold_out: false,
  }));
}

const header = { eyebrow: "Tienda", title: "Todas las piezas", intro: "Hechas a mano." };

describe("CatalogView", () => {
  it("muestra el título, el total y las piezas", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "shop" }}
        state={normal}
        categories={categories}
        result={{ products: makeProducts(12), total: 24 }}
        header={header}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Todas las piezas" })).toBeInTheDocument();
    // Una vez en la barra de PC y otra en la de móvil
    expect(screen.getAllByText("24 piezas")).toHaveLength(2);
    expect(screen.getAllByRole("article")).toHaveLength(12);
  });

  it("las categorías llevan a /tienda/... y «Todo» está marcado", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "shop" }}
        state={{ ...normal, sort: "newest" }}
        categories={categories}
        result={{ products: makeProducts(2), total: 2 }}
        header={header}
      />,
    );

    const filters = screen.getByRole("navigation", { name: "Filtrar por categoría" });
    // Al cambiar de categoría se mantiene el orden elegido
    expect(within(filters).getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/tienda/collares?sort=newest",
    );
    expect(within(filters).getByRole("link", { name: "Todo" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("con más piezas de las que se ven, enseña «Ver más piezas»", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "shop" }}
        state={{ ...normal, category: "collares" }}
        categories={categories}
        result={{ products: makeProducts(12), total: 30 }}
        header={header}
      />,
    );

    expect(screen.getByText("Mostrando 12 de 30 piezas")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver más piezas" })).toHaveAttribute(
      "href",
      "/tienda/collares?page=2",
    );
  });

  it("cuando ya se ven todas, no hay «Ver más piezas»", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "shop" }}
        state={{ ...normal, page: 2 }}
        categories={categories}
        result={{ products: makeProducts(20), total: 20 }}
        header={header}
      />,
    );

    expect(screen.getByText("Mostrando 20 de 20 piezas")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ver más piezas" })).not.toBeInTheDocument();
  });

  it("si todas caben en una tanda, no dice «Mostrando 6 de 6»", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "shop" }}
        state={normal}
        categories={categories}
        result={{ products: makeProducts(6), total: 6 }}
        header={header}
      />,
    );

    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
  });

  it("en una colección, la categoría va detrás del ?", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "collection", slug: "oceano" }}
        state={{ ...normal, category: "pendientes" }}
        categories={categories}
        result={{ products: makeProducts(3), total: 3 }}
        header={{ eyebrow: "Colección", title: "Océano" }}
      />,
    );

    const filters = screen.getByRole("navigation", { name: "Filtrar por categoría" });
    expect(within(filters).getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/colecciones/oceano?category=collares",
    );
    expect(within(filters).getByRole("link", { name: "Pendientes" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("sin piezas con un filtro, lo dice y ofrece verlas todas", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "collection", slug: "oceano" }}
        state={{ ...normal, category: "collares", sort: "price-asc" }}
        categories={categories}
        result={{ products: [], total: 0 }}
        header={{ eyebrow: "Colección", title: "Océano" }}
      />,
    );

    expect(screen.getByText("No hay piezas con estos filtros.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver todas las piezas" })).toHaveAttribute(
      "href",
      "/colecciones/oceano?sort=price-asc",
    );
  });

  it("en la búsqueda sin resultados, enseña su propio mensaje y lleva a la tienda", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "search", query: "zzz" }}
        state={normal}
        categories={categories}
        result={{ products: [], total: 0 }}
        header={{ eyebrow: "Buscar", title: "«zzz»" }}
        emptyText="No hemos encontrado piezas para «zzz»."
      />,
    );

    expect(screen.getByText("No hemos encontrado piezas para «zzz».")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver todas las piezas" })).toHaveAttribute(
      "href",
      "/tienda",
    );
    // Los filtros de categoría mantienen lo buscado
    const filters = screen.getByRole("navigation", { name: "Filtrar por categoría" });
    expect(within(filters).getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/buscar?q=zzz&category=collares",
    );
  });

  it("si la API no responde, avisa con calma", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "shop" }}
        state={normal}
        categories={[]}
        result={null}
        header={header}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Ahora mismo no podemos cargar las piezas");
    // Sin datos, no se inventa un total («0 piezas»)
    expect(screen.queryByText(/^\d+ piezas$/)).not.toBeInTheDocument();
  });

  it("en inglés", () => {
    renderWithProviders(
      <CatalogView
        scope={{ kind: "shop" }}
        state={normal}
        categories={categories}
        result={{ products: makeProducts(12), total: 13 }}
        header={{ eyebrow: "Shop", title: "All pieces" }}
      />,
      { locale: "en" },
    );

    expect(screen.getByText("Showing 12 of 13 pieces")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Show more pieces" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sort: Featured" })).toBeInTheDocument();
  });
});
