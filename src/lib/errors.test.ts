import { describe, expect, test } from "vitest";
import { errorDigest } from "./errors";

describe("errorDigest", () => {
  test("devuelve el digest de un error del servidor", () => {
    const error = Object.assign(new Error("An error occurred in the Server Components render."), {
      digest: "2834178913",
    });
    expect(errorDigest(error)).toBe("2834178913");
  });

  test("sin digest o con uno vacío devuelve null", () => {
    expect(errorDigest(new Error("falló"))).toBeNull();
    expect(errorDigest(Object.assign(new Error("x"), { digest: "  " }))).toBeNull();
  });

  test("tolera valores que no son Error", () => {
    expect(errorDigest("texto")).toBeNull();
    expect(errorDigest(null)).toBeNull();
    expect(errorDigest(undefined)).toBeNull();
    expect(errorDigest({ digest: 42 })).toBeNull();
  });
});
