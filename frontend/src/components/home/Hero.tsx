// Foto grande de la portada con el título y el botón «Explora la colección».
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import styles from "./Hero.module.css";

export default function Hero() {
  const t = useTranslations("home");

  return (
    <section className={styles.hero}>
      {/* Foto guardada en public/images/portada (ya preparada a su tamaño, por eso
          "unoptimized"). preload: es lo primero que se ve, así que se descarga antes. */}
      <Image
        src="/images/portada/hero.webp"
        alt={t("heroImageAlt")}
        fill
        preload
        unoptimized
        sizes="100vw"
        className={styles.image}
      />
      {/* Degradado oscuro abajo para que el texto blanco se lea bien */}
      <div className={styles.shade} aria-hidden="true" />

      <div className={styles.content}>
        <p className={styles.eyebrow}>{t("heroEyebrow")}</p>
        <h1 className={styles.title}>{t("heroTitle")}</h1>
        <Link href="/tienda" className={styles.button}>
          {t("heroCta")}
        </Link>
      </div>
    </section>
  );
}
