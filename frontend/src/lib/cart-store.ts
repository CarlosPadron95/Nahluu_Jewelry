// Cesta guardada en el navegador (localStorage).
//
// Aquí solo guardamos QUÉ piezas hay y CUÁNTAS: { slug, quantity }.
// Precios, fotos y stock se piden siempre a la API cuando hace falta,
// así nadie puede cambiar un precio tocando el localStorage.
//
// React lee esta cesta con useSyncExternalStore (ver cart-context.tsx):
// - subscribeToCart: avisa a React cuando la cesta cambia.
// - getCartSnapshot: devuelve la cesta actual.
// - getServerCartSnapshot: en el servidor no hay navegador → cesta vacía.

export type CartItem = {
  slug: string;
  quantity: number;
};

// Nombre con el que se guarda en el navegador
export const CART_STORAGE_KEY = "nahluu-cesta";

// Máximo de unidades de una misma pieza (la API comprobará el stock real en la fase 4)
export const MAX_QUANTITY_PER_ITEM = 10;

// Siempre la misma lista vacía: React necesita recibir el mismo objeto si nada cambia
const EMPTY_CART: CartItem[] = [];

// Copia en memoria de la cesta (null = aún no se ha leído del navegador)
let cachedItems: CartItem[] | null = null;

// Funciones de React que hay que avisar cuando cambia la cesta
const listeners = new Set<() => void>();

export function getCartSnapshot(): CartItem[] {
  if (cachedItems === null) {
    cachedItems = readFromStorage();
  }
  return cachedItems;
}

export function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART;
}

export function subscribeToCart(listener: () => void): () => void {
  // Con el primer suscriptor empezamos a escuchar otras pestañas:
  // si la cesta cambia en otra pestaña, esta también se actualiza
  if (listeners.size === 0) {
    window.addEventListener("storage", onStorageChange);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("storage", onStorageChange);
    }
  };
}

/**
 * Añade unidades de una pieza (1 si no se dice cuántas).
 * Si ya estaba en la cesta, se suman; nunca pasa de MAX_QUANTITY_PER_ITEM.
 */
export function addToCart(slug: string, quantity = 1): void {
  // Solo números enteros a partir de 1 (por si llega algo raro)
  const amount = Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
  const items = getCartSnapshot();
  const existing = items.find((item) => item.slug === slug);

  const newItems = existing
    ? items.map((item) =>
        item.slug === slug
          ? { ...item, quantity: Math.min(item.quantity + amount, MAX_QUANTITY_PER_ITEM) }
          : item,
      )
    : [...items, { slug, quantity: Math.min(amount, MAX_QUANTITY_PER_ITEM) }];

  saveItems(newItems);
}

/**
 * Cambia las unidades de una pieza que ya está en la cesta (botones − y + de la cesta).
 * Con 0 o menos, la pieza se quita. Nunca pasa de MAX_QUANTITY_PER_ITEM.
 */
export function setItemQuantity(slug: string, quantity: number): void {
  if (!Number.isInteger(quantity)) return;
  if (quantity < 1) {
    removeFromCart(slug);
    return;
  }

  const items = getCartSnapshot();
  const newQuantity = Math.min(quantity, MAX_QUANTITY_PER_ITEM);
  const current = items.find((item) => item.slug === slug);
  // Si la pieza no está o ya tiene esas unidades, no hay nada que guardar
  if (!current || current.quantity === newQuantity) return;

  saveItems(items.map((item) => (item.slug === slug ? { ...item, quantity: newQuantity } : item)));
}

/** Quita una pieza de la cesta (con todas sus unidades). */
export function removeFromCart(slug: string): void {
  const items = getCartSnapshot();
  if (!items.some((item) => item.slug === slug)) return;
  saveItems(items.filter((item) => item.slug !== slug));
}

/** Vacía la cesta (por ejemplo, después de pagar). */
export function clearCart(): void {
  saveItems(EMPTY_CART);
}

/** Número total de piezas: 2 collares + 1 pendiente = 3. */
export function countItems(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

function saveItems(items: CartItem[]) {
  cachedItems = items;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ version: 1, items }));
  } catch {
    // Navegación privada o almacenamiento lleno: la cesta sigue funcionando
    // mientras la pestaña esté abierta, solo que no se guarda.
  }
  listeners.forEach((listener) => listener());
}

function onStorageChange(event: StorageEvent) {
  if (event.key === CART_STORAGE_KEY) {
    cachedItems = null; // se volverá a leer del navegador
    listeners.forEach((listener) => listener());
  }
}

/** Lee la cesta del navegador. Si falta o está estropeada, empieza vacía. */
function readFromStorage(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_CART;

    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || !("items" in data) || !Array.isArray(data.items)) {
      return EMPTY_CART;
    }
    // Nos quedamos solo con las líneas que tienen buena pinta
    return data.items.filter(isValidItem).map((item) => ({
      slug: item.slug,
      quantity: Math.min(item.quantity, MAX_QUANTITY_PER_ITEM),
    }));
  } catch {
    return EMPTY_CART;
  }
}

function isValidItem(item: unknown): item is CartItem {
  if (!item || typeof item !== "object") return false;
  const { slug, quantity } = item as Record<string, unknown>;
  return (
    typeof slug === "string" &&
    slug.length > 0 &&
    typeof quantity === "number" &&
    Number.isInteger(quantity) &&
    quantity > 0
  );
}
