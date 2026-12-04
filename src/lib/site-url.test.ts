import { expect, test } from "vitest";
import { publicSiteUrl } from "./site-url";

test("NEXT_PUBLIC_SITE_URL manda, sin / final", () => {
  expect(publicSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://audazia.dev/", VERCEL_URL: "shop-abc.vercel.app" })).toBe(
    "https://audazia.dev",
  );
  expect(publicSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3310" })).toBe("http://localhost:3310");
});

test("sin NEXT_PUBLIC_SITE_URL, la URL del despliegue de Vercel (preview)", () => {
  expect(publicSiteUrl({ VERCEL_URL: "shop-abc123-lucas.vercel.app" })).toBe("https://shop-abc123-lucas.vercel.app");
  expect(publicSiteUrl({ NEXT_PUBLIC_SITE_URL: "  ", VERCEL_URL: "shop-x.vercel.app/" })).toBe("https://shop-x.vercel.app");
});

test("sin ninguna, undefined", () => {
  expect(publicSiteUrl({})).toBeUndefined();
});
