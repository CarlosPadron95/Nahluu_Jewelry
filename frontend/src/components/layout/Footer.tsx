// Pie de página: enlaces de ayuda e información legal y, en la fila de abajo,
//
//   PC:    © Nahluu Jewelry · Tesoros del océano ...... NAHLUU ...... [Instagram]
//   Móvil: NAHLUU / [Instagram] / © ... (uno debajo de otro, centrados)
//
// El idioma no está aquí: ya se cambia desde la cabecera (o desde el menú en el móvil).
import { getTranslations } from "next-intl/server";

import { InstagramIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";

import styles from "./Footer.module.css";

export default async function Footer({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "footer" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  return (
    <footer className={styles.footer}>
      <div className={styles.links}>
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
      </div>

      {/* Fila de abajo: copyright | logo | Instagram */}
      <div className={styles.bottom}>
        <p className={styles.copyright}>{t("copyright")}</p>

        <Link href="/" className={styles.logo} aria-label={tCommon("home")}>
          NAHLUU
        </Link>

        {/* La tienda solo tiene Instagram (sin Facebook ni Pinterest).
            noopener noreferrer: la pestaña nueva no puede tocar nuestra web */}
        <a
          href={siteConfig.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.instagram}
          aria-label={t("instagram")}
        >
          <InstagramIcon size={22} />
        </a>
      </div>
    </footer>
  );
}
