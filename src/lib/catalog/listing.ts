// Estado del Listado en la URL:
// ?orden=menor-precio&tipo=platos&tipo=tazas&color=arena&disponible=1&precio=15000-30000&pagina=2
// Así se puede compartir, funciona sin JS y sirve como clave de caché de listProducts.

/** Productos por página (el diseño muestra "Mostrando 8 de 12") */
export const PAGE_SIZE = 8;
/** Tope de "Cargar más": evita pedir rangos enormes con ?pagina=9999 */
export const MAX_PAGE = 20;

export const SORT_OPTIONS = [
  { value: "destacados", label: "Destacados" },
  { value: "menor-precio", label: "Menor precio" },
  { value: "mayor-precio", label: "Mayor precio" },
  { value: "novedades", label: "Novedades" },
  { value: "mejor-evaluados", label: "Mejor evaluados" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

// Rangos sobre product_catalog.min_price: min incluido, max excluido
export const PRICE_RANGES = [
  { value: "hasta-15000", label: "Menos de $15.000", min: null, max: 15000 },
  { value: "15000-30000", label: "$15.000 a $30.000", min: 15000, max: 30000 },
  { value: "desde-30000", label: "Más de $30.000", min: 30000, max: null },
] as const;

export type PriceRangeKey = (typeof PRICE_RANGES)[number]["value"];

/** Tope de valores por filtro (tipo, color): evita URLs y claves de caché enormes */
export const MAX_FILTER_VALUES = 10;

export type ListingFilters = {
  sort: SortKey;
  page: number;
  /** Tipo de producto (slugs de product_types, M5). Solo en las categorías. Varios = cualquiera de ellos */
  types: string[];
  /** Color (slugs de colors, M5). Varios = cualquiera de ellos */
  colors: string[];
  /** Disponibilidad: solo productos con stock */
  inStock: boolean;
  price: PriceRangeKey | null;
};

export const DEFAULT_FILTERS: ListingFilters = {
  sort: "destacados",
  page: 1,
  types: [],
  colors: [],
  inStock: false,
  price: null,
};

/** Cambios de "Limpiar filtros": quita todos los filtros y conserva el orden */
export const CLEARED_FILTERS = {
  types: [],
  colors: [],
  inStock: false,
  price: null,
  page: 1,
} satisfies Partial<ListingFilters>;

/** Qué productos lista la página */
export type ListingScope =
  | { kind: "category"; slug: string }
  | { kind: "all" }
  | { kind: "sale" };

export type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Valores de un filtro múltiple (?color=arena&color=oliva): descarta los mal formados y los
// repetidos y los ordena, para que la misma selección en otro orden sea la misma clave de caché
function slugList(value: string | string[] | undefined): string[] {
  const values = (Array.isArray(value) ? value : value ? [value] : []).filter(
    (v) => v.length <= 40 && SLUG.test(v),
  );
  return [...new Set(values)].sort().slice(0, MAX_FILTER_VALUES);
}

function isSortKey(value: string | undefined): value is SortKey {
  return SORT_OPTIONS.some((o) => o.value === value);
}

function isPriceRange(value: string | undefined): value is PriceRangeKey {
  return PRICE_RANGES.some((r) => r.value === value);
}

// Normaliza los searchParams: los valores desconocidos se ignoran (no fragmentan la caché)
export function parseListingParams(params: RawSearchParams, defaultSort: SortKey = "destacados"): ListingFilters {
  const sort = first(params.orden);
  const price = first(params.precio);
  const page = parseInt(first(params.pagina) ?? "", 10);

  return {
    sort: isSortKey(sort) ? sort : defaultSort,
    page: Number.isFinite(page) ? Math.min(Math.max(page, 1), MAX_PAGE) : 1,
    types: slugList(params.tipo),
    colors: slugList(params.color),
    inStock: first(params.disponible) === "1",
    price: isPriceRange(price) ? price : null,
  };
}

// Arma la URL con un orden fijo de parámetros y sin los valores por defecto
export function listingHref(
  pathname: string,
  filters: ListingFilters,
  changes: Partial<ListingFilters> = {},
  defaultSort: SortKey = "destacados",
): string {
  const next = { ...filters, ...changes };
  const query = new URLSearchParams();
  if (next.sort !== defaultSort) query.set("orden", next.sort);
  for (const type of [...next.types].sort()) query.append("tipo", type);
  for (const color of [...next.colors].sort()) query.append("color", color);
  if (next.inStock) query.set("disponible", "1");
  if (next.price) query.set("precio", next.price);
  if (next.page > 1) query.set("pagina", String(next.page));
  const qs = query.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function hasActiveFilters(filters: ListingFilters): boolean {
  return filters.inStock || filters.price !== null || filters.types.length > 0 || filters.colors.length > 0;
}

/** Opción de un filtro Tipo o Color */
export type FacetOption = { value: string; label: string; /** Código del color (#rrggbb) */ swatch?: string };

export type ListingFacets = { types: FacetOption[]; colors: FacetOption[] };

/**
 * Opciones de Tipo y Color con al menos un producto en la sección, en el orden de las tablas
 * (product_types y colors ya vienen ordenadas por sort_order).
 */
export function buildFacets(
  rows: { type_slug: string | null; color_slugs: string[] | null }[],
  types: { slug: string; name: string }[],
  colors: { slug: string; name: string; hex: string }[],
): ListingFacets {
  const usedTypes = new Set(rows.flatMap((r) => (r.type_slug ? [r.type_slug] : [])));
  const usedColors = new Set(rows.flatMap((r) => r.color_slugs ?? []));
  return {
    types: types.filter((t) => usedTypes.has(t.slug)).map((t) => ({ value: t.slug, label: t.name })),
    colors: colors
      .filter((c) => usedColors.has(c.slug))
      .map((c) => ({ value: c.slug, label: c.name, swatch: c.hex })),
  };
}

/**
 * Quita de los filtros los valores que no están entre las opciones (un tipo de otra categoría,
 * un color que ya no existe), para que no filtren a ciegas sin un chip para quitarlos.
 */
export function withValidFacets(filters: ListingFilters, facets: ListingFacets): ListingFilters {
  const types = new Set(facets.types.map((o) => o.value));
  const colors = new Set(facets.colors.map((o) => o.value));
  return {
    ...filters,
    types: filters.types.filter((t) => types.has(t)),
    colors: filters.colors.filter((c) => colors.has(c)),
  };
}

/** Agrega o quita un valor de un filtro múltiple (tipo, color) */
export function toggleValue(list: string[], value: string, on: boolean): string[] {
  const rest = list.filter((v) => v !== value);
  return on ? [...rest, value].sort() : rest;
}

export function priceRange(key: PriceRangeKey) {
  return PRICE_RANGES.find((r) => r.value === key)!;
}

// Consulta de /buscar?q= tal como se muestra: sin espacios de más y con un largo máximo.
// La clave de caché usa además minúsculas ("  Taza " y "taza" son la misma búsqueda).
export function normalizeQuery(params: RawSearchParams): string {
  return (first(params.q) ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
}

/** "1 producto" / "12 productos" */
export function productCount(n: number): string {
  return `${n} ${n === 1 ? "producto" : "productos"}`;
}
