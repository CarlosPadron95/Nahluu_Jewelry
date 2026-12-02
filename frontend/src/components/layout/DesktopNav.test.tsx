import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import DesktopNav from "./DesktopNav";
import type { NavData } from "./nav-data";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));

const navData: NavData = {
  categories: [{ slug: "collares", name: "Collares" }],
  categoryCards: [],
  collections: [{ slug: "oceano", name: "Océano" }],
  collectionCards: [],
};

describe("DesktopNav", () => {
  it("muestra el menú principal", () => {
    renderWithProviders(<DesktopNav data={navData} />);

    expect(screen.getByRole("button", { name: "Tienda" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Colecciones" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Nuestra historia" })).toHaveAttribute(
      "href",
      "/nuestra-historia",
    );
    expect(screen.getByRole("link", { name: "Cuidados" })).toHaveAttribute("href", "/cuidados");
  });

  it("al pulsar «Tienda» se abre su panel con categorías y novedades", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DesktopNav data={navData} />);
    const shop = screen.getByRole("button", { name: "Tienda" });

    await user.click(shop);

    expect(shop).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Collares" })).toHaveAttribute(
      "href",
      "/tienda/collares",
    );
    expect(screen.getByRole("link", { name: "Novedades" })).toHaveAttribute(
      "href",
      "/tienda?sort=newest",
    );
    expect(screen.getByRole("link", { name: "Ver todo" })).toHaveAttribute("href", "/tienda");
  });

  it("solo hay un panel abierto a la vez", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DesktopNav data={navData} />);

    await user.click(screen.getByRole("button", { name: "Tienda" }));
    await user.click(screen.getByRole("button", { name: "Colecciones" }));

    expect(screen.getByRole("button", { name: "Tienda" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("link", { name: "Océano" })).toBeVisible();
  });

  it("un segundo clic cierra el panel", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DesktopNav data={navData} />);
    const shop = screen.getByRole("button", { name: "Tienda" });

    await user.click(shop);
    await user.click(shop);

    expect(shop).toHaveAttribute("aria-expanded", "false");
  });

  it("Escape cierra el panel y devuelve el foco a su botón", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DesktopNav data={navData} />);
    const shop = screen.getByRole("button", { name: "Tienda" });
    await user.click(shop);

    await user.keyboard("{Escape}");

    expect(shop).toHaveAttribute("aria-expanded", "false");
    expect(shop).toHaveFocus();
  });
});
