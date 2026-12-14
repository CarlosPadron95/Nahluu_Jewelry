// Una pieza gris de la cesta mientras carga (cesta lateral y página de la cesta).
import styles from "./CartLineSkeleton.module.css";

export default function CartLineSkeleton({ size = "small" }: { size?: "small" | "large" }) {
  return (
    <li className={styles.line} data-size={size} aria-hidden="true">
      <span className={styles.photo} />
      <span className={styles.text}>
        <span />
        <span />
      </span>
    </li>
  );
}
