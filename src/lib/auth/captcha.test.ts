import { describe, expect, test } from "vitest";
import { CAPTCHA_FIELD, captchaTokenFrom, isCaptchaError } from "./captcha";

function form(value?: string | Blob): FormData {
  const data = new FormData();
  if (value !== undefined) data.set(CAPTCHA_FIELD, value);
  return data;
}

describe("captchaTokenFrom", () => {
  test("devuelve el token sin espacios", () => {
    expect(captchaTokenFrom(form("  0.abc-123  "))).toBe("0.abc-123");
  });

  test("sin token, vacío o demasiado largo devuelve undefined", () => {
    expect(captchaTokenFrom(form())).toBeUndefined();
    expect(captchaTokenFrom(form("   "))).toBeUndefined();
    expect(captchaTokenFrom(form("x".repeat(2049)))).toBeUndefined();
    expect(captchaTokenFrom(form(new Blob(["x"])))).toBeUndefined();
  });

  test("acepta un token de 2048 caracteres", () => {
    expect(captchaTokenFrom(form("x".repeat(2048)))).toHaveLength(2048);
  });
});

describe("isCaptchaError", () => {
  test("solo captcha_failed", () => {
    expect(isCaptchaError({ code: "captcha_failed" })).toBe(true);
    expect(isCaptchaError({ code: "invalid_credentials" })).toBe(false);
    expect(isCaptchaError(null)).toBe(false);
  });
});
