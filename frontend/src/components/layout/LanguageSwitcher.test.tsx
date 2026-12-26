import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import LanguageSwitcher from "./LanguageSwitcher";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
// La dirección de la página (cada test puede poner su «?...»)
let search = "";
vi.mock("next/navigation", () => ({
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(search),
}));

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    search = "";
  });

  it("marca el idioma actual y enlaza al otro", () => {
    renderWithProviders(<LanguageSwitcher />);

    // El español es el actual: no es un enlace
    expect(screen.getByText("ES")).toHaveAttribute("aria-current", "true");
    expect(screen.queryByRole("link", { name: /Español/ })).not.toBeInTheDocument();

    // El inglés lleva a la misma página en inglés
    const english = screen.getByRole("link", { name: "Ver la tienda en English" });
    expect(english).toHaveAttribute("href", "/en");
    expect(english).toHaveAttribute("hreflang", "en");
  });

  it("versión larga para el menú del móvil", () => {
    renderWithProviders(<LanguageSwitcher variant="long" />, { locale: "en" });

    expect(screen.getByText("English")).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "View the shop in Español" })).toHaveTextContent(
      "Español",
    );
  });

  it("conserva lo que va detrás de «?» (por ejemplo, el pedido recién pagado)", () => {
    search = "?session_id=cs_test_abc";
    renderWithProviders(<LanguageSwitcher />);

    expect(screen.getByRole("link", { name: "Ver la tienda en English" })).toHaveAttribute(
      "href",
      "/en?session_id=cs_test_abc",
    );
  });
});
