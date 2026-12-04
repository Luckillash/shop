import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { envValue } from "./env";

// Sesión de invitado (usuario anónimo de Supabase) sin pasar por la pantalla *Continuar como
// invitado*. Con el captcha activo, Turnstile no le entrega token a un navegador automatizado
// (trampa 109) y signInAnonymously respondería captcha_failed. GoTrue se salta el captcha cuando la
// petición trae credenciales de administrador (verifyCaptcha → requireAdminCredentials), así que el
// usuario anónimo se crea con la llave secreta. Después, @supabase/ssr escribe la sesión con el mismo
// nombre y formato de cookie que usa la app (sb-<ref>-auth-token, base64 y en trozos si es larga).

type StorageState = {
  cookies: {
    name: string;
    value: string;
    domain: string;
    path: string;
    expires: number;
    httpOnly: boolean;
    secure: boolean;
    sameSite: "Lax" | "Strict" | "None";
  }[];
  origins: [];
};

/** storageState de Playwright con la sesión de un usuario anónimo nuevo, para `baseURL` */
export async function createGuestStorageState(baseURL: string): Promise<StorageState> {
  const url = envValue("NEXT_PUBLIC_SUPABASE_URL");

  const admin = createClient(url, envValue("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await admin.auth.signInAnonymously();
  if (error || !data.session) {
    throw new Error(`No se pudo crear la sesión de invitado: ${error?.code ?? error?.message ?? "sin sesión"}`);
  }

  const written: { name: string; value: string; options: { path?: string; maxAge?: number; httpOnly?: boolean; secure?: boolean } }[] = [];
  const ssr = createServerClient(url, envValue("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    cookies: {
      getAll: () => [],
      setAll: (cookies) => {
        written.push(...cookies);
      },
    },
  });
  const { error: setError } = await ssr.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  if (setError) throw new Error(`No se pudo guardar la sesión de invitado: ${setError.code ?? setError.message}`);
  // @supabase/ssr escribe las cookies al recibir el evento SIGNED_IN, que puede llegar un tick después
  for (let i = 0; i < 50 && !written.some((c) => c.value); i++) await new Promise((r) => setTimeout(r, 20));
  const cookies = written.filter((c) => c.value);
  if (!cookies.length) throw new Error("@supabase/ssr no escribió la cookie de sesión");

  const { hostname, protocol } = new URL(baseURL);
  const now = Math.floor(Date.now() / 1000);
  return {
    cookies: cookies.map(({ name, value, options }) => ({
      name,
      value,
      domain: hostname,
      path: options.path ?? "/",
      expires: options.maxAge ? now + options.maxAge : -1,
      httpOnly: !!options.httpOnly,
      secure: protocol === "https:" && !!options.secure,
      sameSite: "Lax",
    })),
    origins: [],
  };
}
