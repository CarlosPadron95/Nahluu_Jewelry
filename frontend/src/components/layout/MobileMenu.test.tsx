import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import MobileMenu from "./MobileMenu";
import type { NavData } from "./nav-data";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
vi.mock("next/navigation", () => ({ useParams: () => ({}) }));

const navData: NavData = {
  categories: [
    { slug: "collares", name: "Collares" },
    { slug: "pendientes", name: "Pendientes" },
  ],
  categoryCards: [],
  collections: [{ slug: "oceano", name: "Océano" }],
  collectionCards: [],
};

function renderMenu() {
  renderWithProviders(
    <MobileMenu data={navData} instagramUrl="https://www.instagram.com/prueba/" />,
  );
  return screen.getByRole("button", { name: "Abrir menú" });
}

describe("MobileMenu", () => {
  it("empieza cerrado", () => {
    const openButton = renderMenu();

    expect(openButton).toHaveAttribute("aria-expanded", "false");
    // Cerrado, el panel es "inert": no se puede usar ni con teclado ni con lector de pantalla
    expect(screen.getByRole("dialog", { hidden: true })).toHaveAttribute("inert");
  });

  it("se abre con el ☰ y lleva el foco al botón de cerrar", async () => {
    const user = userEvent.setup();
    const openButton = renderMenu();

    await user.click(openButton);

    expect(openButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Menú" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cerrar menú" })).toHaveFocus();
  });

  it("enseña categorías, colecciones e idiomas", async () => {
    const user = userEvent.setup();
    await user.click(renderMenu());

    expect(screen.getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/tienda/collares",
    );
    expect(screen.getByRole("link", { name: "Océano" })).toHaveAttribute(
      "href",
      "/colecciones/oceano",
    );
    expect(screen.getByRole("link", { name: "Ver la tienda en English" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Instagram" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });

  it("se cierra con Escape y el foco vuelve al ☰", async () => {
    const user = userEvent.setup();
    const openButton = renderMenu();
    await user.click(openButton);

    await user.keyboard("{Escape}");

    expect(openButton).toHaveAttribute("aria-expanded", "false");
    expect(openButton).toHaveFocus();
  });

  it("se cierra al elegir un enlace", async () => {
    const user = userEvent.setup();
    const openButton = renderMenu();
    await user.click(openButton);

    await user.click(screen.getByRole("link", { name: "Collares" }));

    expect(openButton).toHaveAttribute("aria-expanded", "false");
  });

  it("mientras está abierto, la página de detrás no hace scroll", async () => {
    const user = userEvent.setup();
    const openButton = renderMenu();

    await user.click(openButton);
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("");
  });
});
