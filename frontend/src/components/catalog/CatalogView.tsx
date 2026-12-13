// Todo lo que se ve en la tienda, en una categoría o en una colección:
//
//   1. Cabecera (título y frase; en las colecciones, con foto)
//   2. Barra de filtros
//        PC:    «24 piezas» · Todo · Collares · Pendientes · «Ordenar: Destacadas ⌄»
//        Móvil: «Ordenar por · Filtros» (abre un panel) y «24 piezas» debajo
//   3. Rejilla de piezas (o un mensaje si no hay ninguna o la API falla)
//   4. «Mostrando 12 de 24 piezas» y el botón «Ver más piezas»
//
// La página (app/[locale]/tienda/...) busca los datos y se los pasa a este componente.
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import ProductCard from "@/components/product/ProductCard";
import { Link } from "@/i18n/navigation";
import type { CatalogProducts } from "@/lib/catalog";
import {
  PRODUCTS_PER_PAGE,
  SORT_OPTIONS,
  catalogHref,
  withCategory,
  withNextPage,
  withSort,
  type CatalogScope,
  type CatalogState,
} from "@/lib/catalog-params";
import type { Category, Photo } from "@/lib/types";

import CatalogHeader from "./CatalogHeader";
import styles from "./CatalogView.module.css";
import FiltersPanel from "./FiltersPanel";
import type { ViewOption } from "./options";
import SortMenu from "./SortMenu";

// Ancho de cada foto: 2 columnas en móvil, 3 en tablet y 4 en PC (máximo 1100 px)
const CARD_SIZES =
  "(min-width: 1140px) 265px, (min-width: 900px) 24vw, (min-width: 600px) 33vw, 50vw";

type Props = {
  scope: CatalogScope;
  state: CatalogState;
  // Categorías para filtrar (solo las que tienen piezas)
  categories: Category[];
  // null = la API no ha respondido
  result: CatalogProducts | null;
  header: {
    eyebrow: string;
    title: string;
    intro?: string;
    image?: Photo | null;
  };
  // Algo más debajo de la cabecera (en la búsqueda, la caja para buscar otra cosa)
  headerExtra?: ReactNode;
  // Mensaje propio cuando no hay ninguna pieza (en la búsqueda: «No hemos encontrado...»)
  emptyText?: string;
};

export default function CatalogView({
  scope,
  state,
  categories,
  result,
  header,
  headerExtra,
  emptyText,
}: Props) {
  const t = useTranslations("catalog");

  const sortOptions: ViewOption[] = SORT_OPTIONS.map((sort) => ({
    key: sort,
    label: t(`sort.${sort}`),
    href: catalogHref(scope, withSort(state, sort)),
    active: state.sort === sort,
  }));

  const categoryOptions: ViewOption[] = [
    {
      key: "all",
      label: t("all"),
      href: catalogHref(scope, withCategory(state, undefined)),
      active: !state.category && !state.featuredOnly,
    },
    ...categories.map((category) => ({
      key: category.slug,
      label: category.name,
      href: catalogHref(scope, withCategory(state, category.slug)),
      active: state.category === category.slug,
    })),
  ];

  const total = result?.total ?? null;

  return (
    <>
      <CatalogHeader {...header} />
      {headerExtra}

      <div className={styles.catalog}>
        {/* --- Barra de filtros de PC --- */}
        <div className={styles.toolbar}>
          <p className={styles.count}>{total !== null && t("piecesCount", { count: total })}</p>

          {/* Si no hay categorías (la API no responde), un hueco vacío en el centro */}
          {categoryOptions.length > 1 ? (
            <nav aria-label={t("filtersLabel")}>
              <ul className={styles.categories}>
                {categoryOptions.map((option) => (
                  <li key={option.key}>
                    <Link
                      href={option.href}
                      scroll={false}
                      className={styles.categoryLink}
                      aria-current={option.active ? "page" : undefined}
                    >
                      {option.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            <div />
          )}

          <SortMenu options={sortOptions} />
        </div>

        {/* --- Barra y panel de móvil --- */}
        <FiltersPanel sortOptions={sortOptions} categoryOptions={categoryOptions} total={total} />
        {total !== null && (
          <p className={styles.mobileCount}>{t("piecesCount", { count: total })}</p>
        )}

        <Results scope={scope} state={state} result={result} emptyText={emptyText} />
      </div>
    </>
  );
}

type ResultsProps = Pick<Props, "scope" | "state" | "result" | "emptyText">;

/** La rejilla de piezas, o un mensaje si no hay ninguna. */
function Results({ scope, state, result, emptyText }: ResultsProps) {
  const t = useTranslations("catalog");

  // La API no responde: lo decimos con calma (la cabecera y el menú siguen funcionando)
  if (!result) {
    return (
      <p className={styles.message} role="alert">
        {t("error")}
      </p>
    );
  }

  if (result.products.length === 0) {
    const isFiltered = Boolean(state.category || state.featuredOnly);
    return (
      <div className={styles.message}>
        <p>{isFiltered ? t("emptyFiltered") : (emptyText ?? t("empty"))}</p>
        {/* Con filtros: quitarlos. En una colección o una búsqueda: ir a toda la tienda. */}
        {(isFiltered || scope.kind !== "shop") && (
          <Link
            href={
              isFiltered
                ? catalogHref(scope, {
                    ...state,
                    category: undefined,
                    featuredOnly: false,
                    page: 1,
                  })
                : "/tienda"
            }
            className={styles.messageLink}
          >
            {t("clearFilters")}
          </Link>
        )}
      </div>
    );
  }

  const shown = result.products.length;
  const hasMore = shown < result.total;
  // Si todas caben en una sola tanda, no hace falta «Mostrando 6 de 6 piezas»
  const fitsInOnePage = result.total <= PRODUCTS_PER_PAGE;

  return (
    <>
      <ul className={styles.grid}>
        {result.products.map((product) => (
          <li key={product.slug} className={styles.item}>
            <ProductCard product={product} sizes={CARD_SIZES} />
          </li>
        ))}
      </ul>

      {!fitsInOnePage && (
        <div className={styles.more}>
          <p className={styles.showing}>{t("showing", { shown, total: result.total })}</p>
          {/* Rayita que se va llenando según las piezas vistas */}
          <div className={styles.progress} aria-hidden="true">
            <span style={{ width: `${(shown / result.total) * 100}%` }} />
          </div>
          {hasMore && (
            <Link
              href={catalogHref(scope, withNextPage(state))}
              scroll={false}
              className={styles.moreButton}
            >
              {t("loadMore")}
            </Link>
          )}
        </div>
      )}
    </>
  );
}
