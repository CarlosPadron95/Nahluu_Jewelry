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
