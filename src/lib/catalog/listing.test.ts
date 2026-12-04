import { describe, expect, test } from "vitest";
import {
  buildFacets,
  CLEARED_FILTERS,
  DEFAULT_FILTERS,
  hasActiveFilters,
  listingHref,
  MAX_FILTER_VALUES,
  MAX_PAGE,
  normalizeQuery,
  parseListingParams,
  productCount,
  toggleValue,
  withValidFacets,
} from "./listing";

describe("parseListingParams", () => {
  test("sin parámetros usa los valores por defecto", () => {
    expect(parseListingParams({})).toEqual(DEFAULT_FILTERS);
  });

  test("lee orden, disponibilidad, precio y página", () => {
    expect(
      parseListingParams({ orden: "menor-precio", disponible: "1", precio: "15000-30000", pagina: "2" }),
    ).toEqual({ ...DEFAULT_FILTERS, sort: "menor-precio", inStock: true, price: "15000-30000", page: 2 });
  });

  test("lee varios tipos y colores, sin repetidos, ordenados y descartando los mal formados", () => {
    const filters = parseListingParams({
      tipo: ["tazas", "platos", "tazas"],
      color: ["verde-pino", "Arena", "x y", "arena"],
    });
    expect(filters.types).toEqual(["platos", "tazas"]);
    expect(filters.colors).toEqual(["arena", "verde-pino"]);
    expect(parseListingParams({ color: "oliva" }).colors).toEqual(["oliva"]);
  });

  test("acota la cantidad de valores por filtro", () => {
    const many = Array.from({ length: 30 }, (_, i) => `c${String(i).padStart(2, "0")}`);
    expect(parseListingParams({ color: many }).colors).toHaveLength(MAX_FILTER_VALUES);
  });

  test("ignora valores desconocidos y acota la página", () => {
    expect(parseListingParams({ orden: "x", precio: "gratis", pagina: "-3", disponible: "si" })).toEqual(
      DEFAULT_FILTERS,
    );
    expect(parseListingParams({ pagina: "9999" }).page).toBe(MAX_PAGE);
  });

  test("con valores repetidos usa el primero y respeta el orden por defecto de la página", () => {
    expect(parseListingParams({ orden: ["mayor-precio", "novedades"] }).sort).toBe("mayor-precio");
    expect(parseListingParams({}, "novedades").sort).toBe("novedades");
  });
});

describe("listingHref", () => {
  test("omite los valores por defecto y mantiene un orden fijo", () => {
    expect(listingHref("/categorias/ceramica", DEFAULT_FILTERS)).toBe("/categorias/ceramica");
    expect(
      listingHref("/ofertas", DEFAULT_FILTERS, { page: 2, price: "desde-30000", inStock: true, sort: "novedades" }),
    ).toBe("/ofertas?orden=novedades&disponible=1&precio=desde-30000&pagina=2");
  });

  test("repite tipo y color por valor, en orden, y Limpiar filtros los quita", () => {
    const href = listingHref("/categorias/ceramica", DEFAULT_FILTERS, {
      types: ["tazas", "platos"],
      colors: ["arena"],
      inStock: true,
    });
    expect(href).toBe("/categorias/ceramica?tipo=platos&tipo=tazas&color=arena&disponible=1");
    const filters = parseListingParams(Object.fromEntries(groupParams(href)));
    expect(filters.types).toEqual(["platos", "tazas"]);
    expect(listingHref("/categorias/ceramica", { ...filters, sort: "novedades" }, CLEARED_FILTERS)).toBe(
      "/categorias/ceramica?orden=novedades",
    );
  });

  test("el orden por defecto depende de la página", () => {
    const filters = parseListingParams({}, "novedades");
    expect(listingHref("/novedades", filters, {}, "novedades")).toBe("/novedades");
    expect(listingHref("/novedades", filters, { sort: "destacados" }, "novedades")).toBe(
      "/novedades?orden=destacados",
    );
  });
});

// Agrupa los parámetros repetidos como lo hace searchParams de Next ({ tipo: ["a", "b"] })
function groupParams(href: string): [string, string | string[]][] {
  const query = new URLSearchParams(href.split("?")[1] ?? "");
  return [...new Set(query.keys())].map((key) => {
    const values = query.getAll(key);
    return [key, values.length === 1 ? values[0] : values];
  });
}

describe("filtros Tipo y Color", () => {
  const rows = [
    { type_slug: "tazas", color_slugs: ["arena", "terracota"] },
    { type_slug: "floreros", color_slugs: [] },
    { type_slug: null, color_slugs: null },
  ];
  const types = [
    { slug: "tazas", name: "Tazas" },
    { slug: "platos", name: "Platos" },
    { slug: "floreros", name: "Floreros" },
  ];
  const colors = [
    { slug: "arena", name: "Arena", hex: "#d9c7a7" },
    { slug: "crudo", name: "Crudo", hex: "#efe8d8" },
    { slug: "terracota", name: "Terracota", hex: "#b4532a" },
  ];

  test("buildFacets deja solo las opciones con productos, en el orden de las tablas", () => {
    expect(buildFacets(rows, types, colors)).toEqual({
      types: [
        { value: "tazas", label: "Tazas" },
        { value: "floreros", label: "Floreros" },
      ],
      colors: [
        { value: "arena", label: "Arena", swatch: "#d9c7a7" },
        { value: "terracota", label: "Terracota", swatch: "#b4532a" },
      ],
    });
  });

  test("withValidFacets descarta los valores que la sección no tiene", () => {
    const facets = buildFacets(rows, types, colors);
    const filters = { ...DEFAULT_FILTERS, types: ["mantas", "tazas"], colors: ["crudo", "arena"] };
    expect(withValidFacets(filters, facets)).toMatchObject({ types: ["tazas"], colors: ["arena"] });
    expect(withValidFacets(filters, { types: [], colors: [] })).toMatchObject({ types: [], colors: [] });
  });

  test("toggleValue agrega en orden y quita", () => {
    expect(toggleValue(["tazas"], "platos", true)).toEqual(["platos", "tazas"]);
    expect(toggleValue(["platos", "tazas"], "tazas", false)).toEqual(["platos"]);
    expect(toggleValue(["tazas"], "tazas", true)).toEqual(["tazas"]);
  });

  test("hasActiveFilters cuenta tipo y color", () => {
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, colors: ["arena"] })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, types: ["tazas"] })).toBe(true);
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
  });
});

test("normalizeQuery recorta espacios y largo", () => {
  expect(normalizeQuery({ q: "  taza   de  gres " })).toBe("taza de gres");
  expect(normalizeQuery({})).toBe("");
  expect(normalizeQuery({ q: "a".repeat(200) })).toHaveLength(80);
});

test("productCount usa singular y plural", () => {
  expect(productCount(1)).toBe("1 producto");
  expect(productCount(12)).toBe("12 productos");
});
