import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ImgHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";

import type { SearchShortcuts } from "@/lib/catalog";
import { renderWithProviders } from "@/test/utils";

import SearchPanel from "./SearchPanel";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? ""} className={className} />
  ),
}));

const shortcuts: SearchShortcuts = {
  allImage: { url: "https://example.com/todo.webp", width: 1, height: 1, alt: "" },
  categories: [
    { slug: "collares", name: "Collares", image: null },
    { slug: "pendientes", name: "Pendientes", image: null },
  ],
};

/** Pinta el panel y devuelve la lupa (la caja del panel tiene otro botón «Buscar»: la lupa es la de aria-expanded). */
function renderPanel() {
  renderWithProviders(<SearchPanel shortcuts={shortcuts} />);
  return screen
    .getAllByRole("button", { name: "Buscar" })
    .find((button) => button.hasAttribute("aria-expanded"))!;
}

/** El panel (abierto o cerrado). Cerrado sigue en la página, pero con inert. */
function panel() {
  return screen.getByRole("dialog", { name: "Buscador" });
}

function expectClosed() {
  expect(panel()).toHaveAttribute("data-open", "false");
  expect(panel()).toHaveAttribute("inert");
}

describe("SearchPanel", () => {
  it("empieza cerrado", () => {
    const lupa = renderPanel();

    expect(lupa).toHaveAttribute("aria-expanded", "false");
    expectClosed();
  });

  it("la lupa lo abre y ya se puede escribir (el foco está en la caja)", async () => {
    const user = userEvent.setup();
    const lupa = renderPanel();

    await user.click(lupa);

    expect(panel()).toHaveAttribute("data-open", "true");
    expect(panel()).not.toHaveAttribute("inert");
    expect(lupa).toHaveAttribute("aria-expanded", "true");
    expect(within(panel()).getByRole("searchbox", { name: "Buscar en Nahluu" })).toHaveFocus();
    // Mientras está abierto, la página de detrás no hace scroll
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("tiene las tarjetas Ver todo, Collares y Pendientes", async () => {
    const user = userEvent.setup();
    await user.click(renderPanel());

    const shortcutsNav = within(panel()).getByRole("navigation", { name: "Explorar la tienda" });
    expect(within(shortcutsNav).getByRole("link", { name: "Ver todo" })).toHaveAttribute(
      "href",
      "/tienda",
    );
    expect(within(shortcutsNav).getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/tienda/collares",
    );
    expect(within(shortcutsNav).getByRole("link", { name: "Pendientes" })).toHaveAttribute(
      "href",
      "/tienda/pendientes",
    );
  });

  it("la ✕ lo cierra y el foco vuelve a la lupa", async () => {
    const user = userEvent.setup();
    const lupa = renderPanel();

    await user.click(lupa);
    await user.click(within(panel()).getByRole("button", { name: "Cerrar el buscador" }));

    expectClosed();
    expect(lupa).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("Escape lo cierra y el foco vuelve a la lupa", async () => {
    const user = userEvent.setup();
    const lupa = renderPanel();

    await user.click(lupa);
    await user.keyboard("{Escape}");

    expectClosed();
    expect(lupa).toHaveFocus();
  });

  it("pulsar fuera (en la parte borrosa) lo cierra", async () => {
    const user = userEvent.setup();
    const lupa = renderPanel();
    await user.click(lupa);

    // La capa borrosa es el elemento justo antes del panel
    fireEvent.click(panel().previousElementSibling as HTMLElement);

    expectClosed();
  });

  it("al pulsar una tarjeta, se cierra", async () => {
    const user = userEvent.setup();
    await user.click(renderPanel());

    fireEvent.click(within(panel()).getByRole("link", { name: "Collares" }));

    expectClosed();
  });
});
