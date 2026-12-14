// Forma de los datos que devuelve la API de Django (ver backend/apps/catalog/serializers.py).
// Si cambia el backend, hay que cambiar también estos tipos.

export type Photo = {
  url: string;
  width: number | null;
  height: number | null;
  alt: string;
};

export type Category = {
  slug: string;
  name: string;
  product_count: number;
};

export type Collection = {
  slug: string;
  name: string;
  description: string;
  image: Photo | null;
  product_count: number;
};

export type ProductCard = {
  slug: string;
  name: string;
  price_cents: number;
  currency: string;
  category: { slug: string; name: string };
  collection: { slug: string; name: string } | null;
  image: Photo | null;
  hover_image: Photo | null;
  is_new: boolean;
  is_low_stock: boolean;
  is_sold_out: boolean;
};

// Ficha completa de una pieza (/catalog/products/<slug>/)
export type ProductDetail = ProductCard & {
  description: string;
  // «Materiales y medidas»: un detalle por línea en el panel
  details: string[];
  // Todas las fotos, para la galería
  images: Photo[];
  // «También te puede gustar» (hasta 4 piezas)
  related: ProductCard[];
};

// Las listas largas llegan por páginas
export type Page<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

// --- Cesta comprobada por la API (POST /cart/, ver backend/apps/cart/views.py) ---

// Una pieza que se queda en la cesta
export type CheckedCartLine = {
  slug: string;
  name: string;
  price_cents: number;
  image: Photo | null;
  quantity: number;
  line_total_cents: number;
  // true si ya no se pueden añadir más unidades (no dice cuántas quedan)
  max_reached: boolean;
  // true si la API ha bajado las unidades que pedía el navegador
  was_reduced: boolean;
};

// Una pieza que la API ha quitado de la cesta
export type RemovedCartLine = {
  slug: string;
  // Solo si la pieza sigue publicada (agotada); null si ya no está disponible
  name: string | null;
  reason: "sold_out" | "unavailable";
};

export type CheckedCart = {
  lines: CheckedCartLine[];
  removed: RemovedCartLine[];
  item_count: number;
  subtotal_cents: number;
  currency: string;
  free_shipping: {
    threshold_cents: number;
    remaining_cents: number;
  };
};
