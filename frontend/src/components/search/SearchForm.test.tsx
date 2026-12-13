import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import SearchForm from "./SearchForm";

// Un router de prueba que apunta adónde se quiere ir
const push = vi.hoisted(() => vi.fn());
vi.mock("@/i18n/navigation", async () => ({
  ...(await import("@/test/mock-navigation")),
  useRouter: () => ({ push, replace: vi.fn() }),
}));

describe("SearchForm", () => {
  beforeEach(() => {
    push.mockReset();
  });

  it("la caja dice «Buscar en Nahluu» y es un buscador", () => {
    renderWithProviders(<SearchForm />);

    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Buscar en Nahluu" })).toHaveAttribute(
      "placeholder",
      "Buscar en Nahluu",
    );
  });

  it("al pulsar Enter, lleva a /buscar con lo escrito (sin espacios de sobra)", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    renderWithProviders(<SearchForm onSearch={onSearch} />);

    await user.type(screen.getByRole("searchbox"), "  concha {Enter}");

    expect(push).toHaveBeenCalledWith({ pathname: "/buscar", query: { q: "concha" } });
    expect(onSearch).toHaveBeenCalled();
  });

  it("la lupa de dentro también busca", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SearchForm defaultValue="aros" />);

    await user.click(screen.getByRole("button", { name: "Buscar" }));

    expect(push).toHaveBeenCalledWith({ pathname: "/buscar", query: { q: "aros" } });
  });

  it("con la caja vacía no hace nada", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    renderWithProviders(<SearchForm onSearch={onSearch} />);

    await user.type(screen.getByRole("searchbox"), "   {Enter}");

    expect(push).not.toHaveBeenCalled();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("en inglés", () => {
    renderWithProviders(<SearchForm />, { locale: "en" });

    expect(screen.getByRole("searchbox", { name: "Search Nahluu" })).toHaveAttribute(
      "placeholder",
      "Search Nahluu",
    );
  });
});
