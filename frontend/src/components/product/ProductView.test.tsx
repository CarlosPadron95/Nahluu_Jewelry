import { screen, within } from "@testing-library/react";
import type { ImgHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";

import type { ProductCard, ProductDetail } from "@/lib/types";
import { renderWithProviders } from "@/test/utils";

import ProductView from "./ProductView";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? ""} className={className} />
  ),
}));

const relatedPiece: ProductCard = {
  slug: "pendientes-concha",
  name: "Pendientes Concha",
  price_cents: 3900,
  currency: "EUR",
  category: { slug: "pendientes", name: "Pendientes" },
  collection: null,
  image: null,
  hover_image: null,
  is_new: false,
  is_low_stock: false,
  is_sold_out: false,
};

function makeProduct(fields: Partial<ProductDetail> = {}): ProductDetail {
  return {
    ...relatedPiece,
    slug: "collar-marea",
    name: "Collar Marea",
    price_cents: 4550,
    category: { slug: "collares", name: "Collares" },
    is_new: true,
    description: "Un collar fino.\n\nHecho a mano en Gran Canaria.",
    details: ["Plata 925 chapada en oro", "Largo: 45 cm"],
    images: [{ url: "https://example.com/collar.webp", width: 900, height: 1200, alt: "" }],
    related: [relatedPiece],
    ...fields,
  };
}

describe("ProductView", () => {
  it("migas de pan: Inicio / Tienda / Collares / Collar Marea", () => {
    renderWithProviders(<ProductView product={makeProduct()} />);

    const breadcrumbs = screen.getByRole("navigation", { name: "Estás aquí" });
    expect(within(breadcrumbs).getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/");
    expect(within(breadcrumbs).getByRole("link", { name: "Tienda" })).toHaveAttribute(
      "href",
      "/tienda",
    );
    expect(within(breadcrumbs).getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/tienda/collares",
    );
    expect(within(breadcrumbs).getByText("Collar Marea")).toHaveAttribute("aria-current", "page");
  });

  it("nombre, categoría, precio con impuestos y etiqueta", () => {
    renderWithProviders(<ProductView product={makeProduct()} />);

    expect(screen.getByRole("heading", { level: 1, name: "Collar Marea" })).toBeInTheDocument();
    expect(screen.getByText("Collares · Hecho a mano")).toBeInTheDocument();
    expect(screen.getByText("Impuestos incluidos")).toBeInTheDocument();
    // Intl separa el número y el € con un espacio especial
    expect(screen.getAllByText(/45,50/).length).toBeGreaterThan(0);
    expect(screen.getByText("Nuevo")).toHaveAttribute("data-label", "new");
  });

  it("apartados: descripción (abierta), materiales, cuidados y envíos", () => {
    const { container } = renderWithProviders(<ProductView product={makeProduct()} />);

    const sections = container.querySelectorAll("details");
    expect(sections).toHaveLength(4);
    expect(sections[0]).toHaveAttribute("open");
    expect(screen.getByText("Hecho a mano en Gran Canaria.")).toBeInTheDocument();
    expect(screen.getByText("Largo: 45 cm")).toBeInTheDocument();
    expect(screen.getByText(/Ponte la joya después del perfume/)).toBeInTheDocument();
    expect(screen.getByText(/Enviamos a todo el mundo desde Gran Canaria/)).toBeInTheDocument();
  });

  it("sin descripción ni detalles, esos apartados no salen", () => {
    const { container } = renderWithProviders(
      <ProductView product={makeProduct({ description: "", details: [] })} />,
    );

    expect(container.querySelectorAll("details")).toHaveLength(2);
    expect(screen.queryByText("Descripción")).not.toBeInTheDocument();
  });

  it("«También te puede gustar» con las piezas relacionadas", () => {
    renderWithProviders(<ProductView product={makeProduct()} />);

    const related = screen.getByRole("region", { name: "También te puede gustar" });
    expect(within(related).getByRole("link", { name: "Pendientes Concha" })).toHaveAttribute(
      "href",
      "/producto/pendientes-concha",
    );
  });

  it("sin piezas relacionadas, no hay sección", () => {
    renderWithProviders(<ProductView product={makeProduct({ related: [] })} />);

    expect(screen.queryByText("También te puede gustar")).not.toBeInTheDocument();
  });

  it("en inglés", () => {
    renderWithProviders(<ProductView product={makeProduct({ is_new: false })} />, {
      locale: "en",
    });

    expect(screen.getByText("Collares · Handmade")).toBeInTheDocument();
    expect(screen.getByText("Taxes included")).toBeInTheDocument();
    // El precio sale junto al nombre y en la barra fija del móvil
    expect(screen.getAllByText("€45.50")).toHaveLength(2);
    expect(screen.getByText("Materials & size")).toBeInTheDocument();
  });
});
