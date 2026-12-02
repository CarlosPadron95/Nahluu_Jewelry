// Pie de página: ayuda, información legal, Instagram e idioma.
import { getTranslations } from "next-intl/server";

import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";

import styles from "./Footer.module.css";
import LanguageSwitcher from "./LanguageSwitcher";

export default async function Footer({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "footer" });

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <nav aria-label={t("help")}>
          <ul className={styles.line}>
            <li>
              <Link href="/envios">{t("shipping")}</Link>
            </li>
            <li>
              <Link href="/cambios-y-devoluciones">{t("returns")}</Link>
            </li>
            <li>
              <Link href="/preguntas-frecuentes">{t("faq")}</Link>
            </li>
            <li>
              <Link href="/contacto">{t("contact")}</Link>
            </li>
          </ul>
        </nav>

        <nav aria-label={t("legal")}>
          <ul className={styles.line}>
            <li>
              <Link href="/aviso-legal">{t("legalNotice")}</Link>
            </li>
            <li>
              <Link href="/privacidad">{t("privacy")}</Link>
            </li>
            <li>
              <Link href="/cookies">{t("cookies")}</Link>
            </li>
            <li>
              <Link href="/terminos">{t("terms")}</Link>
            </li>
          </ul>
        </nav>

        {/* La tienda solo tiene Instagram (sin Facebook ni Pinterest) */}
        {siteConfig.instagramUrl && (
          <p className={styles.line}>
            <a href={siteConfig.instagramUrl} target="_blank" rel="noopener noreferrer">
              {t("instagram")}
            </a>
          </p>
        )}

        <LanguageSwitcher variant="long" className={styles.language} />

        <p className={styles.copyright}>{t("copyright")}</p>
      </div>
    </footer>
  );
}
