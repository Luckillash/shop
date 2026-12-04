-- M14 · rate_limits_m14: rate limiting de ventana fija en PostgreSQL (D-005).
-- Contadores por clave rl:<acción>:<ip|usuario>. La primera vez que se usa una clave, la ventana
-- empieza a correr; mientras siga abierta, cada intento suma 1, y cuando vence, el siguiente
-- intento abre una ventana nueva desde 1. Solo lo usa el backend (src/lib/rate-limit-server.ts)
-- con service_role: anon y authenticated no pueden leer ni escribir la tabla ni llamar a las
-- funciones. El cron diario (/api/cron/expirar-pedidos) borra los contadores vencidos.
-- Idempotente (if not exists + create or replace + revoke/grant).

create table if not exists public.rate_limits (
  key text primary key,
  hits integer not null check (hits > 0),
  expires_at timestamptz not null
);

alter table public.rate_limits enable row level security;
-- Sin policies: solo service_role (salta RLS) la usa
revoke all on table public.rate_limits from anon, authenticated;

create index if not exists rate_limits_expires_at_idx on public.rate_limits (expires_at);

-- Intentos de la ventana abierta (0 si no hay o ya venció)
create or replace function public.rate_limit_count(p_key text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select r.hits from public.rate_limits r where r.key = p_key and r.expires_at > now()),
    0
  );
$$;

-- Suma un intento y devuelve el total de la ventana (una sola sentencia: atómico ante concurrencia)
create or replace function public.rate_limit_hit(p_key text, p_window_seconds integer)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hits integer;
begin
  if p_key is null or length(p_key) = 0 or length(p_key) > 200 then
    raise exception 'p_key inválida';
  end if;
  if p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'p_window_seconds debe estar entre 1 y 86400';
  end if;

  insert into public.rate_limits as r (key, hits, expires_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set hits = case when r.expires_at <= now() then 1 else r.hits + 1 end,
        expires_at = case when r.expires_at <= now() then excluded.expires_at else r.expires_at end
  returning r.hits into v_hits;

  return v_hits;
end;
$$;

-- Borra los contadores vencidos; devuelve cuántos
create or replace function public.purge_rate_limits()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  delete from public.rate_limits where expires_at <= now();
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.rate_limit_count(text) from public, anon, authenticated;
revoke all on function public.rate_limit_hit(text, integer) from public, anon, authenticated;
revoke all on function public.purge_rate_limits() from public, anon, authenticated;
grant execute on function public.rate_limit_count(text) to service_role;
grant execute on function public.rate_limit_hit(text, integer) to service_role;
grant execute on function public.purge_rate_limits() to service_role;
