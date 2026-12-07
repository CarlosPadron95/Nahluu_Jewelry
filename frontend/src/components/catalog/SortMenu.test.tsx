import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import type { ViewOption } from "./options";
import SortMenu from "./SortMenu";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));

const options: ViewOption[] = [
  { key: "featured", label: "Destacadas", href: { pathname: "/tienda", query: {} }, active: false },
  {
    key: "newest",
    label: "Novedades",
    href: { pathname: "/tienda", query: { sort: "newest" } },
    active: true,
  },
];

describe("SortMenu", () => {
  it("el botón dice el orden elegido y la lista empieza cerrada", () => {
    renderWithProviders(<SortMenu options={options} />);

    const button = screen.getByRole("button", { name: "Ordenar: Novedades" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Destacadas" })).not.toBeInTheDocument();
  });

  it("al pulsarlo se abre la lista con enlaces normales", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SortMenu options={options} />);

    await user.click(screen.getByRole("button", { name: "Ordenar: Novedades" }));

    expect(screen.getByRole("button", { name: "Ordenar: Novedades" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("link", { name: "Destacadas" })).toHaveAttribute("href", "/tienda");
    expect(screen.getByRole("link", { name: "Novedades" })).toHaveAttribute("aria-current", "true");
  });

  it("Escape la cierra y el foco vuelve al botón", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SortMenu options={options} />);
    const button = screen.getByRole("button", { name: "Ordenar: Novedades" });

    await user.click(button);
    await user.keyboard("{Escape}");

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("al elegir una opción, la lista se cierra", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SortMenu options={options} />);

    await user.click(screen.getByRole("button", { name: "Ordenar: Novedades" }));
    await user.click(screen.getByRole("link", { name: "Destacadas" }));

    expect(screen.queryByRole("link", { name: "Destacadas" })).not.toBeInTheDocument();
  });

  it("pulsar fuera la cierra", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <SortMenu options={options} />
        <p>Fuera</p>
      </>,
    );

    await user.click(screen.getByRole("button", { name: "Ordenar: Novedades" }));
    await user.click(screen.getByText("Fuera"));

    expect(screen.queryByRole("link", { name: "Destacadas" })).not.toBeInTheDocument();
  });
});
