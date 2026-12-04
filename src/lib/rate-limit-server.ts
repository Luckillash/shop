import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { createRateLimiter, type RateLimitClient } from "./rate-limit";

// Cliente real del rate limiting (M14). Las RPC solo las puede ejecutar service_role, y las claves
// las arma el servidor (acción + IP o usuario ya verificado), nunca el cliente.

const postgresClient: RateLimitClient = {
  async count(key) {
    const { data, error } = await createSupabaseAdmin().rpc("rate_limit_count", { p_key: key });
    if (error) throw error;
    return data ?? 0;
  },
  async hit(key, windowSeconds) {
    const { data, error } = await createSupabaseAdmin().rpc("rate_limit_hit", { p_key: key, p_window_seconds: windowSeconds });
    if (error) throw error;
    return data;
  },
};

export const rateLimiter = createRateLimiter(async () => postgresClient);

/** Cron diario: borra los contadores vencidos */
export async function purgeRateLimits(): Promise<{ deleted: number }> {
  const { data, error } = await createSupabaseAdmin().rpc("purge_rate_limits");
  if (error) throw error;
  return { deleted: data };
}
