// Banda de arena de la portada: foto tipo polaroid + «Cada pieza llega como un tesoro».
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import styles from "./StoryBand.module.css";

export default function StoryBand() {
  const t = useTranslations("home");

  return (
    <section className={styles.band} aria-labelledby="como-un-tesoro">
      <div className={styles.inner}>
        {/* figure + figcaption: la foto y su pie van juntos */}
        <figure className={styles.polaroid}>
          <div className={styles.photo}>
            <Image
              src="/images/portada/historia.webp"
              alt={t("storyImageAlt")}
              fill
              unoptimized
              sizes="(min-width: 900px) 352px, 232px"
              className={styles.image}
            />
          </div>
          <figcaption className={styles.caption}>{t("storyCaption")}</figcaption>
        </figure>

        <div className={styles.content}>
          <p className={styles.eyebrow}>{t("storyEyebrow")}</p>
          <h2 id="como-un-tesoro" className={styles.title}>
            {t("storyTitle")}
          </h2>
          <p className={styles.text}>{t("storyText")}</p>
          <Link href="/nuestra-historia" className={styles.button}>
            {t("storyCta")}
          </Link>
        </div>
      </div>
    </section>
  );
}
