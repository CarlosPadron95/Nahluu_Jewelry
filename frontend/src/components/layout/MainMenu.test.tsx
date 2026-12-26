import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import MainMenu from "./MainMenu";
import type { NavData } from "./nav-data";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
vi.mock("next/navigation", () => ({
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

const navData: NavData = {
  categories: [
    { slug: "collares", name: "Collares" },
    { slug: "pendientes", name: "Pendientes" },
  ],
  collections: [{ slug: "oceano", name: "Océano" }],
};

function renderMenu() {
  renderWithProviders(<MainMenu data={navData} />);
  return screen.getByRole("button", { name: "Menú" });
}

/** Abre el menú y devuelve los botones de Tienda y Colecciones. */
async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(renderMenu());
  return {
    shop: screen.getByRole("button", { name: "Tienda" }),
    collections: screen.getByRole("button", { name: "Colecciones" }),
  };
}

/** El contenido que despliega un botón de apartado (Tienda o Colecciones). */
function contentOf(button: HTMLElement) {
  return document.getElementById(button.getAttribute("aria-controls") ?? "");
}

describe("MainMenu", () => {
  it("empieza cerrado", () => {
    const openButton = renderMenu();

    expect(openButton).toHaveAttribute("aria-expanded", "false");
    // Cerrado, el panel es "inert": no se puede usar ni con teclado ni con lector de pantalla
    expect(screen.getByRole("dialog", { hidden: true })).toHaveAttribute("inert");
  });

  it("se abre con «Menú» y lleva el foco a «Cerrar»", async () => {
    const user = userEvent.setup();
    const openButton = renderMenu();

    await user.click(openButton);

    expect(openButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Menú" })).not.toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveFocus();
  });

  it("Tienda y Colecciones empiezan plegados, con el símbolo +", async () => {
    const user = userEvent.setup();
    const { shop, collections } = await openMenu(user);

    for (const button of [shop, collections]) {
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(contentOf(button)).toHaveAttribute("inert");
      // El + tiene dos rayas (horizontal y vertical)
      expect(button.querySelectorAll("line")).toHaveLength(2);
    }
  });

  it("al pulsar Tienda se despliega y el + pasa a −", async () => {
    const user = userEvent.setup();
    const { shop } = await openMenu(user);

    await user.click(shop);

    expect(shop).toHaveAttribute("aria-expanded", "true");
    expect(contentOf(shop)).not.toHaveAttribute("inert");
    // El − solo tiene la raya horizontal
    expect(shop.querySelectorAll("line")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/tienda/collares",
    );
    expect(screen.getByRole("link", { name: "Novedades" })).toHaveAttribute(
      "href",
      "/tienda?sort=newest",
    );
    expect(screen.getByRole("link", { name: "Destacadas" })).toHaveAttribute(
      "href",
      "/tienda?featured=true",
    );
  });

  it("al pulsar otra vez Tienda se pliega", async () => {
    const user = userEvent.setup();
    const { shop } = await openMenu(user);

    await user.click(shop);
    await user.click(shop);

    expect(shop).toHaveAttribute("aria-expanded", "false");
    expect(contentOf(shop)).toHaveAttribute("inert");
  });

  it("solo hay un apartado abierto a la vez", async () => {
    const user = userEvent.setup();
    const { shop, collections } = await openMenu(user);

    await user.click(shop);
    await user.click(collections);

    expect(collections).toHaveAttribute("aria-expanded", "true");
    expect(shop).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("link", { name: "Océano" })).toHaveAttribute(
      "href",
      "/colecciones/oceano",
    );
  });

  it("al volver a abrir el menú, los apartados empiezan plegados", async () => {
    const user = userEvent.setup();
    const openButton = renderMenu();
    await user.click(openButton);
    await user.click(screen.getByRole("button", { name: "Tienda" }));

    await user.keyboard("{Escape}");
    await user.click(openButton);

    expect(screen.getByRole("button", { name: "Tienda" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("enseña Nuestra historia, Cuidados y el idioma (sin Contacto)", async () => {
    const user = userEvent.setup();
    await openMenu(user);

    expect(screen.getByRole("link", { name: "Nuestra historia" })).toHaveAttribute(
      "href",
      "/nuestra-historia",
    );
    expect(screen.getByRole("link", { name: "Cuidados" })).toHaveAttribute("href", "/cuidados");
    expect(screen.getByRole("link", { name: "Ver la tienda en English" })).toBeInTheDocument();
    // Contacto está en el pie de página, no en el menú
    expect(screen.queryByRole("link", { name: "Contacto" })).not.toBeInTheDocument();
  });

  it("se cierra con «Cerrar» y el foco vuelve a «Menú»", async () => {
    const user = userEvent.setup();
    const openButton = renderMenu();
    await user.click(openButton);

    await user.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(openButton).toHaveAttribute("aria-expanded", "false");
    expect(openButton).toHaveFocus();
  });

  it("se cierra con Escape y el foco vuelve a «Menú»", async () => {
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

    await user.click(screen.getByRole("link", { name: "Cuidados" }));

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

  it("en inglés dice «Menu» y «Close»", async () => {
    const user = userEvent.setup();
    renderWithProviders(<MainMenu data={navData} />, { locale: "en" });

    await user.click(screen.getByRole("button", { name: "Menu" }));

    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Shop" })).toBeInTheDocument();
  });
});
