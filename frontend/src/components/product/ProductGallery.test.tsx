import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ImgHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";

import type { Photo } from "@/lib/types";
import { renderWithProviders } from "@/test/utils";

import ProductGallery from "./ProductGallery";

// En los tests, la foto de Next.js es un <img> normal
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? ""} className={className} />
  ),
}));

function makePhotos(count: number): Photo[] {
  return Array.from({ length: count }, (_, index) => ({
    url: `https://example.com/foto-${index + 1}.webp`,
    width: 900,
    height: 1200,
    alt: index === 0 ? "" : `Collar Marea, foto ${index + 1}`,
  }));
}

describe("ProductGallery", () => {
  it("cada foto se puede ampliar; sin texto alternativo propio, usa el nombre", () => {
    renderWithProviders(<ProductGallery images={makePhotos(3)} name="Collar Marea" />);

    expect(screen.getByRole("button", { name: "Ampliar foto 1 de 3" })).toBeInTheDocument();
    expect(screen.getByAltText("Collar Marea")).toBeInTheDocument();
    expect(screen.getByAltText("Collar Marea, foto 2")).toBeInTheDocument();
  });

  it("pulsar una miniatura la marca como la foto que se ve", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductGallery images={makePhotos(3)} name="Collar Marea" />);

    expect(screen.getByRole("button", { name: "Ver foto 1 de 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Ver foto 3 de 3" }));

    expect(screen.getByRole("button", { name: "Ver foto 3 de 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("button", { name: "Ver foto 1 de 3" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("pulsar una foto la abre a pantalla completa, con el foco en «Cerrar»", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductGallery images={makePhotos(3)} name="Collar Marea" />);

    await user.click(screen.getByRole("button", { name: "Ampliar foto 2 de 3" }));

    const dialog = screen.getByRole("dialog", {
      name: "Fotos de Collar Marea a pantalla completa",
    });
    expect(within(dialog).getByText("Foto 2 de 3")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Cerrar" })).toHaveFocus();
    // Mientras está abierta, la página de detrás no hace scroll
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("a pantalla completa, las flechas pasan de foto (y después de la última, la primera)", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductGallery images={makePhotos(3)} name="Collar Marea" />);
    await user.click(screen.getByRole("button", { name: "Ampliar foto 3 de 3" }));
    const dialog = screen.getByRole("dialog");

    await user.click(within(dialog).getByRole("button", { name: "Foto siguiente" }));
    expect(within(dialog).getByText("Foto 1 de 3")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(within(dialog).getByText("Foto 3 de 3")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(within(dialog).getByText("Foto 2 de 3")).toBeInTheDocument();
  });

  it("Escape cierra la pantalla completa y el foco vuelve a la última foto vista", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductGallery images={makePhotos(3)} name="Collar Marea" />);
    await user.click(screen.getByRole("button", { name: "Ampliar foto 1 de 3" }));

    await user.keyboard("{ArrowRight}");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ampliar foto 2 de 3" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Ver foto 2 de 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(document.body.style.overflow).toBe("");
  });

  it("con una sola foto no hay miniaturas ni flechas", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductGallery images={makePhotos(1)} name="Collar Marea" />);

    expect(screen.queryByRole("button", { name: /Ver foto/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ampliar foto 1 de 1" }));
    expect(screen.queryByRole("button", { name: "Foto siguiente" })).not.toBeInTheDocument();
  });

  it("sin fotos, solo el hueco de color", () => {
    renderWithProviders(<ProductGallery images={[]} name="Collar Marea" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("enseña la etiqueta de la pieza", () => {
    renderWithProviders(
      <ProductGallery
        images={makePhotos(2)}
        name="Collar Marea"
        label={{ text: "Agotado", kind: "soldOut" }}
      />,
    );

    expect(screen.getByText("Agotado")).toHaveAttribute("data-label", "soldOut");
  });
});
