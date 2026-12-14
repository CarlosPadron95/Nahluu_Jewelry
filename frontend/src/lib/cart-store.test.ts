import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  CART_STORAGE_KEY,
  MAX_QUANTITY_PER_ITEM,
  addToCart,
  clearCart,
  countItems,
  getCartSnapshot,
  removeFromCart,
  setItemQuantity,
  subscribeToCart,
} from "./cart-store";

/** Lo que hay guardado ahora mismo en el navegador. */
function savedItems() {
  return JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "null")?.items;
}

/** Simula que otra pestaña ha guardado una cesta distinta. */
function changeFromAnotherTab(value: string | null) {
  if (value === null) {
    window.localStorage.removeItem(CART_STORAGE_KEY);
  } else {
    window.localStorage.setItem(CART_STORAGE_KEY, value);
  }
  window.dispatchEvent(new StorageEvent("storage", { key: CART_STORAGE_KEY }));
}

describe("cart-store", () => {
  // Cada test empieza con la cesta vacía
  beforeEach(() => {
    clearCart();
  });

  it("añade una pieza nueva con cantidad 1 y la guarda en el navegador", () => {
    addToCart("collar-marea");

    expect(getCartSnapshot()).toEqual([{ slug: "collar-marea", quantity: 1 }]);
    expect(savedItems()).toEqual([{ slug: "collar-marea", quantity: 1 }]);
  });

  it("si la pieza ya estaba, suma una unidad", () => {
    addToCart("collar-marea");
    addToCart("pendientes-concha");
    addToCart("collar-marea");

    expect(getCartSnapshot()).toEqual([
      { slug: "collar-marea", quantity: 2 },
      { slug: "pendientes-concha", quantity: 1 },
    ]);
    expect(countItems(getCartSnapshot())).toBe(3);
  });

  it(`no pasa de ${MAX_QUANTITY_PER_ITEM} unidades de la misma pieza`, () => {
    for (let i = 0; i < MAX_QUANTITY_PER_ITEM + 3; i++) {
      addToCart("collar-marea");
    }

    expect(getCartSnapshot()).toEqual([{ slug: "collar-marea", quantity: MAX_QUANTITY_PER_ITEM }]);
  });

  it("puede añadir varias unidades de golpe (sin pasar del máximo)", () => {
    addToCart("collar-marea", 3);
    addToCart("collar-marea", 4);
    expect(getCartSnapshot()).toEqual([{ slug: "collar-marea", quantity: 7 }]);

    addToCart("collar-marea", 9);
    expect(getCartSnapshot()).toEqual([{ slug: "collar-marea", quantity: MAX_QUANTITY_PER_ITEM }]);
  });

  it("si la cantidad es rara (0, negativa, con decimales), añade solo una", () => {
    addToCart("collar-marea", 0);
    addToCart("pendientes-concha", -2);
    addToCart("aros-cuarzo-rosa", 1.5);

    expect(getCartSnapshot()).toEqual([
      { slug: "collar-marea", quantity: 1 },
      { slug: "pendientes-concha", quantity: 1 },
      { slug: "aros-cuarzo-rosa", quantity: 1 },
    ]);
  });

  it("avisa a los suscriptores cuando cambia la cesta", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToCart(listener);

    addToCart("collar-marea");
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    addToCart("collar-marea");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("si la cesta cambia en otra pestaña, se actualiza", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToCart(listener);

    changeFromAnotherTab(
      JSON.stringify({ version: 1, items: [{ slug: "aros-cuarzo-rosa", quantity: 2 }] }),
    );

    expect(listener).toHaveBeenCalled();
    expect(getCartSnapshot()).toEqual([{ slug: "aros-cuarzo-rosa", quantity: 2 }]);
    unsubscribe();
  });

  it("si lo guardado está estropeado, empieza con la cesta vacía", () => {
    const unsubscribe = subscribeToCart(() => {});

    changeFromAnotherTab("esto no es JSON");
    expect(getCartSnapshot()).toEqual([]);

    changeFromAnotherTab(JSON.stringify({ version: 1, items: "nada" }));
    expect(getCartSnapshot()).toEqual([]);

    unsubscribe();
  });

  it("descarta las líneas con datos raros y respeta el máximo", () => {
    const unsubscribe = subscribeToCart(() => {});

    changeFromAnotherTab(
      JSON.stringify({
        version: 1,
        items: [
          { slug: "collar-marea", quantity: 2 },
          { slug: "", quantity: 1 },
          { slug: "pendientes-concha", quantity: -3 },
          { slug: "colgante-brujula", quantity: 1.5 },
          { slug: "aros-cuarzo-rosa", quantity: 999 },
          "basura",
        ],
      }),
    );

    expect(getCartSnapshot()).toEqual([
      { slug: "collar-marea", quantity: 2 },
      { slug: "aros-cuarzo-rosa", quantity: MAX_QUANTITY_PER_ITEM },
    ]);
    unsubscribe();
  });

  it("sin nada guardado, la cesta está vacía", () => {
    const unsubscribe = subscribeToCart(() => {});

    changeFromAnotherTab(null);

    expect(getCartSnapshot()).toEqual([]);
    expect(countItems(getCartSnapshot())).toBe(0);
    unsubscribe();
  });

  describe("cambiar unidades y quitar piezas (botones de la cesta)", () => {
    beforeEach(() => {
      addToCart("collar-marea", 2);
      addToCart("pendientes-brisa");
    });

    it("cambia las unidades de una pieza y lo guarda", () => {
      setItemQuantity("collar-marea", 5);

      expect(savedItems()).toEqual([
        { slug: "collar-marea", quantity: 5 },
        { slug: "pendientes-brisa", quantity: 1 },
      ]);
    });

    it(`no pasa de ${MAX_QUANTITY_PER_ITEM} unidades`, () => {
      setItemQuantity("collar-marea", 25);

      expect(getCartSnapshot()[0].quantity).toBe(MAX_QUANTITY_PER_ITEM);
    });

    it("con 0 unidades, la pieza se quita", () => {
      setItemQuantity("collar-marea", 0);

      expect(getCartSnapshot()).toEqual([{ slug: "pendientes-brisa", quantity: 1 }]);
    });

    it("no hace nada con cantidades raras ni con piezas que no están", () => {
      const listener = vi.fn();
      const unsubscribe = subscribeToCart(listener);

      setItemQuantity("collar-marea", 1.5);
      setItemQuantity("no-esta", 3);
      setItemQuantity("collar-marea", 2); // ya tenía 2
      removeFromCart("no-esta");

      expect(listener).not.toHaveBeenCalled();
      expect(countItems(getCartSnapshot())).toBe(3);
      unsubscribe();
    });

    it("quita una pieza con todas sus unidades", () => {
      removeFromCart("collar-marea");

      expect(getCartSnapshot()).toEqual([{ slug: "pendientes-brisa", quantity: 1 }]);
      expect(savedItems()).toEqual([{ slug: "pendientes-brisa", quantity: 1 }]);
    });
  });
});
