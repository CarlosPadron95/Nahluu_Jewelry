// Página 404 dentro de la tienda (con cabecera y pie, en el idioma de la visita).
// El diseño definitivo de Stitch se aplicará en la fase de contenido.
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import styles from "./not-found.module.css";

export default function NotFoundPage() {
  const t = useTranslations("notFound");

  return (
    <div className={styles.page}>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className={styles.text}>{t("text")}</p>
      <Link href="/" className={styles.button}>
        {t("back")}
      </Link>
    </div>
  );
}
