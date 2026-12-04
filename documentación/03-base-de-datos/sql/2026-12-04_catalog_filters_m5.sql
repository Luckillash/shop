-- M5 (fase 8, 2026-12-04): filtros Tipo y Color del Listado (B17), brand_slug (B20) y
-- código de color de las variantes (B33). Idempotente: se puede ejecutar otra vez.
--
-- · product_types: tipos de producto por categoría (Cerámica → Tazas, Platos…). El tipo de un
--   producto debe ser de su misma categoría (FK compuesta).
-- · colors: nombre del color tal como lo guarda product_variants.attributes->>'color', con su
--   slug para la URL (?color=verde-pino) y su código para la muestra.
-- · product_catalog: agrega al final brand_slug, type_slug, type_name y color_slugs (colores de
--   las variantes activas que están en colors).
-- · search_products: devuelve las columnas nuevas (su lista de columnas es explícita).

-- 1. Tipos de producto ------------------------------------------------------------------------
create table if not exists public.product_types (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.categories (id) on delete cascade,
  name         text not null check (length(name) between 1 and 60),
  slug         text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order   int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (category_id, slug),
  unique (id, category_id)          -- destino de la FK compuesta de products
);

alter table public.products add column if not exists type_id uuid;
-- Cubre la FK compuesta (advisor unindexed_foreign_keys). Migración aparte: catalog_filters_m5_fk_index
drop index if exists public.products_type_id_idx;
create index if not exists products_type_category_idx on public.products (type_id, category_id);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_type_category_fkey') then
    -- MATCH SIMPLE: sin tipo (type_id null) no se revisa nada. Si el producto cambia de
    -- categoría con un tipo de la anterior, la FK lo rechaza: hay que cambiar o quitar el tipo.
    alter table public.products
      add constraint products_type_category_fkey
      foreign key (type_id, category_id) references public.product_types (id, category_id);
  end if;
end $$;

-- 2. Colores ----------------------------------------------------------------------------------
create table if not exists public.colors (
  slug        text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null unique check (length(name) between 1 and 40),
  hex         text not null check (hex ~ '^#[0-9a-f]{6}$'),
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Índice de expresión para la vista (color de cada variante)
create index if not exists product_variants_color_idx
  on public.product_variants ((attributes->>'color'))
  where attributes ? 'color';

-- updated_at automático
drop trigger if exists set_updated_at on public.product_types;
create trigger set_updated_at before update on public.product_types
  for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.colors;
create trigger set_updated_at before update on public.colors
  for each row execute function public.set_updated_at();

-- 3. RLS: lectura pública, gestión solo del admin ---------------------------------------------
alter table public.product_types enable row level security;
alter table public.colors        enable row level security;

drop policy if exists "product_types: lectura pública" on public.product_types;
create policy "product_types: lectura pública" on public.product_types
  for select to anon, authenticated using (true);

drop policy if exists "colors: lectura pública" on public.colors;
create policy "colors: lectura pública" on public.colors
  for select to anon, authenticated using (true);

do $$
declare
  r record;
begin
  for r in select * from (values ('product_types', 'product_types: admin'), ('colors', 'colors: admin')) as t(tbl, prefix)
  loop
    execute format('drop policy if exists %I on public.%I', r.prefix || ' inserta', r.tbl);
    execute format('create policy %I on public.%I for insert to authenticated
                    with check ((select public.is_admin()))', r.prefix || ' inserta', r.tbl);

    execute format('drop policy if exists %I on public.%I', r.prefix || ' actualiza', r.tbl);
    execute format('create policy %I on public.%I for update to authenticated
                    using ((select public.is_admin())) with check ((select public.is_admin()))',
                   r.prefix || ' actualiza', r.tbl);

    execute format('drop policy if exists %I on public.%I', r.prefix || ' borra', r.tbl);
    execute format('create policy %I on public.%I for delete to authenticated
                    using ((select public.is_admin()))', r.prefix || ' borra', r.tbl);
  end loop;
end $$;

-- 4. Vista del catálogo: columnas nuevas al final (create or replace solo permite agregarlas ahí)
create or replace view public.product_catalog
with (security_invoker = true) as
select
  p.id, p.slug, p.name, p.description, p.base_price, p.compare_at_price,
  p.currency, p.is_featured, p.category_id,
  c.slug  as category_slug,
  c.name  as category_name,
  b.name  as brand_name,
  agg.min_price,
  agg.total_stock,
  img.url as cover_image,
  rv.avg_rating,
  coalesce(rv.review_count, 0) as review_count,
  p.created_at,
  b.slug  as brand_slug,
  t.slug  as type_slug,
  t.name  as type_name,
  coalesce(col.slugs, '{}'::text[]) as color_slugs
from public.products p
left join public.categories    c on c.id = p.category_id
left join public.brands        b on b.id = p.brand_id
left join public.product_types t on t.id = p.type_id
left join lateral (
  select min(coalesce(v.price, p.base_price)) as min_price,
         coalesce(sum(v.stock), 0)::int      as total_stock
    from public.product_variants v
   where v.product_id = p.id and v.is_active
) agg on true
left join lateral (
  select i.url from public.product_images i
   where i.product_id = p.id
   order by i.sort_order limit 1
) img on true
left join lateral (
  select round(avg(r.rating)::numeric, 1) as avg_rating,
         count(*)::int                     as review_count
    from public.reviews r
   where r.product_id = p.id and r.is_published
) rv on true
left join lateral (
  select array_agg(distinct k.slug order by k.slug) as slugs
    from public.product_variants v
    join public.colors k on k.name = v.attributes->>'color'
   where v.product_id = p.id and v.is_active
) col on true
where p.is_active;

-- 5. search_products con las columnas nuevas -------------------------------------------------
create or replace function public.search_products(q text, max_results int default 24)
returns setof public.product_catalog
language sql
stable
security invoker
set search_path = ''
as $$
  with query as (
    select websearch_to_tsquery('spanish', q) as ts,
           translate(lower(trim(q)), 'áéíóúüñ', 'aeiouun') as term,
           least(greatest(max_results, 1), 48) as max_rows
  ),
  full_text as (
    select c.*, ts_rank(p.search_vector, query.ts) as score, 0::real as tiebreak
      from public.product_catalog c
      join public.products p on p.id = c.id
      cross join query
     where length(query.term) > 0
       and p.search_vector @@ query.ts
  ),
  fuzzy as (
    select c.*,
           greatest(
             extensions.word_similarity(query.term, translate(lower(c.name), 'áéíóúüñ', 'aeiouun')),
             extensions.word_similarity(query.term, translate(lower(coalesce(c.category_name, '')), 'áéíóúüñ', 'aeiouun'))
           ) as score,
           extensions.similarity(query.term, translate(lower(c.name), 'áéíóúüñ', 'aeiouun')) as tiebreak
      from public.product_catalog c
      cross join query
     where length(query.term) > 1
       and not exists (select 1 from full_text)
  )
  select id, slug, name, description, base_price, compare_at_price, currency, is_featured,
         category_id, category_slug, category_name, brand_name, min_price, total_stock,
         cover_image, avg_rating, review_count, created_at,
         brand_slug, type_slug, type_name, color_slugs
    from (
      select * from full_text
      union all
      select * from fuzzy where score >= 0.4
    ) r
   order by score desc, tiebreak desc, name
   limit (select max_rows from query);
$$;

revoke execute on function public.search_products(text, int) from public;
grant execute on function public.search_products(text, int) to anon, authenticated;

-- 6. Datos: colores del seed y tipos aprobados por el dueño (04-12-2026) -----------------------
insert into public.colors (slug, name, hex, sort_order) values
  ('arena',      'Arena',      '#d9c7a7', 1),
  ('crudo',      'Crudo',      '#efe8d8', 2),
  ('terracota',  'Terracota',  '#b4532a', 3),
  ('oliva',      'Oliva',      '#76763f', 4),
  ('verde-pino', 'Verde pino', '#2f5d46', 5),
  ('grafito',    'Grafito',    '#3d3c39', 6)
on conflict (slug) do nothing;

insert into public.product_types (category_id, name, slug, sort_order)
select c.id, t.name, t.slug, t.sort_order
  from (values
    ('ceramica',       'Tazas',      'tazas',      1),
    ('ceramica',       'Platos',     'platos',     2),
    ('ceramica',       'Fuentes',    'fuentes',    3),
    ('ceramica',       'Floreros',   'floreros',   4),
    ('textiles',       'Cojines',    'cojines',    1),
    ('textiles',       'Mantas',     'mantas',     2),
    ('textiles',       'Paños',      'panos',      3),
    ('velas-y-aromas', 'Velas',      'velas',      1),
    ('velas-y-aromas', 'Difusores',  'difusores',  2),
    ('cocina',         'Frascos',    'frascos',    1),
    ('cocina',         'Utensilios', 'utensilios', 2),
    ('cocina',         'Tablas',     'tablas',     3)
  ) as t(category_slug, name, slug, sort_order)
  join public.categories c on c.slug = t.category_slug
on conflict (category_id, slug) do nothing;

-- Tipo de los productos del seed (solo si todavía no tienen uno)
update public.products p
   set type_id = t.id
  from (values
    ('taza-de-gres-esmaltado',     'tazas'),
    ('plato-hondo-de-gres',        'platos'),
    ('fuente-ovalada-para-horno',  'fuentes'),
    ('florero-de-greda',           'floreros'),
    ('cojin-de-lino',              'cojines'),
    ('manta-de-lana-tejida',       'mantas'),
    ('set-de-panos-de-cocina',     'panos'),
    ('vela-de-soya-en-frasco',     'velas'),
    ('difusor-de-varillas',        'difusores'),
    ('frasco-de-vidrio-con-tapa',  'frascos'),
    ('set-de-cucharas-de-madera',  'utensilios'),
    ('tabla-de-rauli-para-picar',  'tablas')
  ) as m(product_slug, type_slug)
  join public.product_types t on t.slug = m.type_slug
 where p.slug = m.product_slug
   and t.category_id = p.category_id
   and p.type_id is null;
