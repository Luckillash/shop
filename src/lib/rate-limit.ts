// Rate limiting con ventana fija en PostgreSQL (D-005, M14): tabla rate_limits con claves
// rl:<acción>:<ip|usuario>, vía las RPC rate_limit_count y rate_limit_hit (solo service_role).
// Fail-open: si la BD no responde a tiempo, deja pasar y lo registra. Lo crítico (cupones, stock,
// totales) lo vuelve a validar PostgreSQL en la operación misma, así que no se abre un agujero.
// Sin "server-only" para poder probarlo con un cliente falso: el real está en rate-limit-server.ts.

/** Lo mínimo que necesita el limitador */
export type RateLimitClient = {
  /** Intentos de la ventana abierta (0 si no hay o ya venció) */
  count(key: string): Promise<number>;
  /** Suma un intento; si no hay ventana abierta, abre una de windowSeconds. Devuelve el total */
  hit(key: string, windowSeconds: number): Promise<number>;
};

export type RateLimitRule = {
  /** "coupon" → rl:coupon:<id> */
  action: string;
  /** Intentos permitidos dentro de la ventana */
  limit: number;
  windowSeconds: number;
};

/** Aplicar cupón: 10 códigos inexistentes cada 10 minutos por IP */
export const COUPON_RATE_LIMIT: RateLimitRule = { action: "coupon", limit: 10, windowSeconds: 600 };

/** Ingresar: 10 intentos fallidos cada 15 minutos por IP (contra la fuerza bruta de contraseñas) */
export const LOGIN_RATE_LIMIT: RateLimitRule = { action: "login", limit: 10, windowSeconds: 900 };

/** Crear cuenta: 5 por hora por IP */
export const SIGNUP_RATE_LIMIT: RateLimitRule = { action: "signup", limit: 5, windowSeconds: 3600 };

/** *¿Olvidaste tu contraseña?*: 5 correos por hora por IP (cada uno envía un correo real) */
export const RESET_RATE_LIMIT: RateLimitRule = { action: "reset", limit: 5, windowSeconds: 3600 };

/** Comprar como invitado (sesiones anónimas de Supabase, D-008): 10 por hora por IP */
export const GUEST_RATE_LIMIT: RateLimitRule = { action: "guest", limit: 10, windowSeconds: 3600 };

/** Crear pedidos (cada uno reserva stock): 10 por hora por usuario */
export const ORDER_RATE_LIMIT: RateLimitRule = { action: "order", limit: 10, windowSeconds: 3600 };

/** Reintentar el pago o cambiar de medio (cada intento llama a la pasarela): 20 por hora por usuario */
export const PAYMENT_RATE_LIMIT: RateLimitRule = { action: "payment", limit: 20, windowSeconds: 3600 };

/** Cambiar la contraseña desde Datos personales: 5 intentos por hora por usuario (7.5) */
export const PASSWORD_RATE_LIMIT: RateLimitRule = { action: "password", limit: 5, windowSeconds: 3600 };

/** Publicar o editar una opinión (7.6): 10 por hora por usuario */
export const REVIEW_RATE_LIMIT: RateLimitRule = { action: "review", limit: 10, windowSeconds: 3600 };

const TIMEOUT_MS = 1500;

export function rateLimitKey(rule: RateLimitRule, id: string): string {
  return `rl:${rule.action}:${id}`;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`El rate limiting no respondió en ${ms} ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function createRateLimiter(getClient: () => Promise<RateLimitClient>, timeoutMs = TIMEOUT_MS) {
  async function run<T>(fallback: T, task: (client: RateLimitClient) => Promise<T>): Promise<T> {
    try {
      return await withTimeout(
        getClient().then((client) => task(client)),
        timeoutMs,
      );
    } catch (error) {
      console.error("[rate-limit] no disponible, se deja pasar:", error);
      return fallback;
    }
  }

  return {
    /** true si ya se alcanzó el límite (no cuenta un intento) */
    isLimited(rule: RateLimitRule, id: string): Promise<boolean> {
      return run(false, async (client) => (await client.count(rateLimitKey(rule, id))) >= rule.limit);
    },
    /** Cuenta un intento; la ventana empieza con el primero */
    hit(rule: RateLimitRule, id: string): Promise<void> {
      return run(undefined, async (client) => {
        await client.hit(rateLimitKey(rule, id), rule.windowSeconds);
      });
    },
  };
}

/** IP del cliente desde los encabezados del proxy (en producción, el proxy debe sobrescribirlos) */
export function clientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
