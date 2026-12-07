import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import FiltersPanel from "./FiltersPanel";
import type { ViewOption } from "./options";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));

const sortOptions: ViewOption[] = [
  { key: "featured", label: "Destacadas", href: { pathname: "/tienda", query: {} }, active: true },
  {
    key: "newest",
    label: "Novedades",
    href: { pathname: "/tienda", query: { sort: "newest" } },
    active: false,
  },
];

function categoryOptions(active: string): ViewOption[] {
  return [
    {
      key: "all",
      label: "Todo",
      href: { pathname: "/tienda", query: {} },
      active: active === "all",
    },
    {
      key: "collares",
      label: "Collares",
      href: { pathname: "/tienda/[category]", params: { category: "collares" }, query: {} },
      active: active === "collares",
    },
  ];
}

/** El panel (abierto o cerrado). Cerrado sigue en la página, pero con inert. */
function panel() {
  return screen.getByRole("dialog");
}

/** Comprueba que el panel está cerrado y no se puede usar (inert). */
function expectClosed() {
  expect(panel()).toHaveAttribute("data-open", "false");
  expect(panel()).toHaveAttribute("inert");
}

function renderPanel(active = "all") {
  return renderWithProviders(
    <FiltersPanel sortOptions={sortOptions} categoryOptions={categoryOptions(active)} total={24} />,
  );
}

describe("FiltersPanel", () => {
  it("empieza cerrado: el panel no se puede usar", () => {
    renderPanel();

    // inert: cerrado, no está ni para el tabulador ni para los lectores de pantalla
    expectClosed();
    expect(screen.getByRole("button", { name: "Filtros" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("«Filtros» abre el panel con el orden y las categorías", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: "Filtros" }));

    const dialog = screen.getByRole("dialog", { name: "Ordenar y filtrar" });
    expect(dialog).toHaveAttribute("data-open", "true");
    expect(dialog).not.toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Novedades" })).toHaveAttribute(
      "href",
      "/tienda?sort=newest",
    );
    expect(screen.getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/tienda/collares",
    );
    expect(screen.getByRole("button", { name: "Ver 24 piezas" })).toBeInTheDocument();
  });

  it("mientras está abierto, la página de detrás no hace scroll", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: "Ordenar por" }));
    expect(document.body.style.overflow).toBe("hidden");

    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(document.body.style.overflow).toBe("");
  });

  it("Escape lo cierra y el foco vuelve al botón que lo abrió", async () => {
    const user = userEvent.setup();
    renderPanel();
    const opener = screen.getByRole("button", { name: "Ordenar por" });

    await user.click(opener);
    await user.keyboard("{Escape}");

    expectClosed();
    expect(opener).toHaveFocus();
  });

  it("al elegir una opción, se cierra", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    fireEvent.click(screen.getByRole("link", { name: "Novedades" }));

    expectClosed();
  });

  it("«Ver 24 piezas» lo cierra", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(screen.getByRole("button", { name: "Ver 24 piezas" }));

    expectClosed();
  });

  it("marca la opción elegida", async () => {
    const user = userEvent.setup();
    renderPanel("collares");

    await user.click(screen.getByRole("button", { name: "Filtros" }));

    expect(screen.getByRole("link", { name: "Collares" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Todo" })).not.toHaveAttribute("aria-current");
  });
});
