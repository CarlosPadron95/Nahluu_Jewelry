// Portada de la tienda (diseño «Inicio v2» de Stitch).
//
// 1. Foto grande con «Descubre tu tesoro del mar»
// 2. La colección: las piezas destacadas
// 3. Banda de arena: «Cada pieza llega como un tesoro»
// 4. Fila de confianza
//
// La newsletter («Un 10 % en tu primer tesoro») se añadirá cuando esté decidida.
import { setRequestLocale } from "next-intl/server";

import FeaturedProducts from "@/components/home/FeaturedProducts";
import Hero from "@/components/home/Hero";
import StoryBand from "@/components/home/StoryBand";
import TrustRow from "@/components/home/TrustRow";
import { getHomeProducts } from "@/lib/catalog";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const products = await getHomeProducts(locale);

  return (
    <>
      <Hero />
      <FeaturedProducts products={products} />
      <StoryBand />
      <TrustRow />
    </>
  );
}
