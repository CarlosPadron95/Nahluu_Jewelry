"use client";

// Caja de búsqueda: «Buscar en Nahluu» con la lupa dentro, a la derecha.
// Se usa en el panel de la lupa (cabecera) y en la página de resultados.
//
// Al pulsar Enter (o la lupa) lleva a /buscar?q=lo-que-se-ha-escrito.
// Si la caja está vacía, no hace nada.
import { useTranslations } from "next-intl";
import { useId, type FormEvent, type Ref } from "react";

import { SearchIcon } from "@/components/icons";
import { useRouter } from "@/i18n/navigation";
import { MAX_SEARCH_LENGTH } from "@/lib/catalog-params";

import styles from "./SearchForm.module.css";

type Props = {
  // Lo que ya estaba buscado (en la página de resultados)
  defaultValue?: string;
  // Para que el panel pueda poner el foco en la caja al abrirse
  inputRef?: Ref<HTMLInputElement>;
  // Se llama después de buscar (el panel lo usa para cerrarse)
  onSearch?: () => void;
  // true sobre fondo crema: la caja pasa a ser blanca para que se vea
  onCream?: boolean;
  className?: string;
};

export default function SearchForm({
  defaultValue = "",
  inputRef,
  onSearch,
  onCream = false,
  className,
}: Props) {
  const t = useTranslations("search");
  const router = useRouter();
  const inputId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    if (!query) return;

    router.push({ pathname: "/buscar", query: { q: query } });
    onSearch?.();
  }

  return (
    <form
      role="search"
      className={`${styles.form} ${onCream ? styles.onCream : ""} ${className ?? ""}`}
      onSubmit={handleSubmit}
    >
      {/* La etiqueta no se ve, pero los lectores de pantalla la leen */}
      <label htmlFor={inputId} className="sr-only">
        {t("label")}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        name="q"
        type="search"
        className={styles.input}
        placeholder={t("placeholder")}
        defaultValue={defaultValue}
        maxLength={MAX_SEARCH_LENGTH}
        autoComplete="off"
        // En el móvil, la tecla Enter del teclado dice «Buscar»
        enterKeyHint="search"
      />
      <button type="submit" className={styles.submit} aria-label={t("submit")}>
        <SearchIcon size={28} />
      </button>
    </form>
  );
}
