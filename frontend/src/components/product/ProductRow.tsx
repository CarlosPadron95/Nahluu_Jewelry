// Una fila de piezas con su título:
// - «También te puede gustar» en la ficha de producto
// - Las piezas destacadas de la cesta vacía
//
//            TESOROS DEL OCÉANO
//         También te puede gustar
//   [pieza]  [pieza]  [pieza]  [pieza]      ← 2 por fila en el móvil, 4 en PC
import type { ProductCard as ProductCardData } from "@/lib/types";

import ProductCard from "./ProductCard";
import styles from "./ProductRow.module.css";

// Ancho de cada foto: 2 columnas en el móvil y 4 en PC
const SIZES = "(min-width: 1140px) 265px, (min-width: 900px) 24vw, 50vw";

type Props = {
  // id del título (la sección se anuncia con él a los lectores de pantalla)
  id: string;
  eyebrow: string;
  title: string;
  products: ProductCardData[];
};

export default function ProductRow({ id, eyebrow, title, products }: Props) {
  return (
    <section className={styles.row} aria-labelledby={id}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      <ul className={styles.grid}>
        {products.map((product) => (
          <li key={product.slug} className={styles.item}>
            <ProductCard product={product} sizes={SIZES} />
          </li>
        ))}
      </ul>
    </section>
  );
}
