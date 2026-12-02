// Portada provisional. En el paso 2 de esta fase se sustituye por la portada real.
import { getTranslations, setRequestLocale } from "next-intl/server";

import styles from "./page.module.css";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "home" });

  return (
    <div className={styles.pagina}>
      <p className={styles.rotulo}>{t("eyebrow")}</p>
      <h1 className={styles.logo}>NAHLUU</h1>
      <p className={styles.texto}>{t("tagline")}</p>
      <p className={styles.aviso}>{t("comingSoon")}</p>
    </div>
  );
}
