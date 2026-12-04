// Captcha de Supabase Auth con Cloudflare Turnstile. Con la protección activada en Supabase
// (Authentication → Bot and Abuse Protection), Ingresar, Crear cuenta, ¿Olvidaste tu contraseña? y
// la sesión de invitado fallan sin un token. Sin NEXT_PUBLIC_TURNSTILE_SITE_KEY no se muestra el
// widget ni se envía token: el orden es definir la variable, desplegar y recién entonces activarlo.

/** Site key pública de Turnstile. NEXT_PUBLIC_: queda fija en el build */
export const CAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;

/** Campo del FormData que lleva el token a la Server Action */
export const CAPTCHA_FIELD = "captchaToken";

/** Turnstile entrega tokens de hasta 2048 caracteres */
const MAX_TOKEN_LENGTH = 2048;

/** Token del formulario, o undefined (Supabase lo ignora si la protección está desactivada) */
export function captchaTokenFrom(formData: FormData): string | undefined {
  const value = formData.get(CAPTCHA_FIELD);
  if (typeof value !== "string") return undefined;
  const token = value.trim();
  return token !== "" && token.length <= MAX_TOKEN_LENGTH ? token : undefined;
}

/** Supabase rechazó el token (falta, venció o ya se usó) */
export function isCaptchaError(error: { code?: string } | null | undefined): boolean {
  return error?.code === "captcha_failed";
}
