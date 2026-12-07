// Lo que se ve durante un instante mientras llegan las piezas:
// el hueco del título y unas tarjetas grises del mismo tamaño que las de verdad.
// Así la página no «salta» cuando aparecen las piezas.
import styles from "./CatalogSkeleton.module.css";

// Tarjetas grises: 2 filas en PC (4 columnas)
const PLACEHOLDER_CARDS = 8;

export default function CatalogSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true">
      <div className={styles.title} />
      <div className={styles.text} />
      <div className={styles.bar} />
      <ul className={styles.grid} aria-hidden="true">
        {Array.from({ length: PLACEHOLDER_CARDS }, (_, index) => (
          <li key={index}>
            <div className={styles.photo} />
            <div className={styles.line} />
            <div className={styles.shortLine} />
          </li>
        ))}
      </ul>
    </div>
  );
}
