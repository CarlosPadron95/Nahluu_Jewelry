// Lo que se ve un instante mientras llega la pieza: los huecos de la foto y del texto,
// del mismo tamaño que la ficha de verdad (así la página no «salta»).
import styles from "./ProductSkeleton.module.css";

export default function ProductSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true">
      <div className={styles.photo} />
      <div className={styles.info}>
        <div className={styles.short} />
        <div className={styles.title} />
        <div className={styles.short} />
        <div className={styles.button} />
      </div>
    </div>
  );
}
