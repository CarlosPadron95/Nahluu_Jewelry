// Cualquier dirección de la tienda que no existe (por ejemplo /es/lo-que-sea)
// muestra la página 404 de la tienda, con su cabecera y su pie.
import { notFound } from "next/navigation";

export default function CatchAllPage() {
  notFound();
}
