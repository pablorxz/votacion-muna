# Backend - Nuestro MuNa

## Objetivo

Definir como se guardan, protegen y exponen los datos de la votacion ciudadana no oficial.

El backend debe permitir:

- Guardar votos reales.
- Evitar votos repetidos por correo electronico.
- Mostrar resultados agregados sin exponer datos personales.
- Mostrar ultimos votos en tiempo real con solo el primer nombre.
- Servir las 20 propuestas, sus metadatos e imagenes/renders desde Supabase.
- Mantener una base simple para lanzar rapido.

## Stack previsto

- Base de datos: Supabase Postgres.
- API: Supabase Data API y endpoints server-side de la app cuando haga falta proteger claves o validar abuso.
- Realtime: Supabase Realtime sobre una tabla publica sanitizada, no sobre la tabla privada de votos.
- Storage: Supabase Storage para renders administrables de propuestas.
- Frontend hosting: Cloudflare Pages.

Proyecto Supabase actual:

- Nombre: `nuestro-muna`.
- Region observada al crear: West US (Oregon).
- Si se quiere cambiar de region, hacerlo antes de cargar datos reales.

## Principios de datos

- No usar login.
- Pedir solo nombre y correo electronico.
- Un voto por correo electronico normalizado.
- No publicar correo, apellido, IP, user agent ni senales anti-abuso.
- Guardar senales anti-abuso como hashes cuando se usen.
- Separar tablas privadas de vistas/tablas publicas.
- El usuario elige dos favoritos, sin ranking.
- El top 3 corresponde a resultados agregados de toda la votacion.

## Anti-abuso v1

La capa minima recomendada es Cloudflare Turnstile en el flujo de voto, no al cargar la pagina.

Regla:

- El frontend renderiza Turnstile en el popup de registro o justo antes de enviar el voto.
- Turnstile genera un token temporal en el navegador.
- El frontend envia ese token como `turnstileToken` a `POST /api/vote`.
- La API valida el token contra Cloudflare Siteverify antes de llamar a `submit_vote` en Supabase.
- Si falta el token, es invalido, expiro o ya fue usado, la API rechaza el voto.

Razon:

- Poner Turnstile al cargar la pagina fricciona a todas las personas, incluso a quienes solo estan leyendo.
- Ponerlo en `/api/vote` protege la accion que importa: registrar votos.
- No se usa bloqueo duro por IP como regla principal, porque redes compartidas como universidades, oficinas o eventos podrian concentrar muchos votos legitimos.
- Las senales de IP, user agent y fingerprint opcional se guardan solo como hashes para auditoria y abuso evidente.

## Decision de esquema v1

Como la regla actual es elegir exactamente dos favoritos sin ranking, el voto se guarda en una sola fila con `proposal_1_id` y `proposal_2_id`.

No se crea `vote_selections` en v1. Esa tabla era util para un top 3/top 5 o ranking ordenado, pero ahora agregaria complejidad y permitiria votos incompletos si una insercion queda a medias. Si el producto cambia a top 3/top 5 en el futuro, se migra a una tabla de selecciones.

La lista de opciones de votacion queda definida como los 20 equipos seleccionados por la fuente oficial. Aunque medios mencionan 17 anteproyectos finales, no se encontro una lista oficial publica completa de esos 17; por eso el producto no filtra a 17. Los estados de concurso deben conservar la diferencia entre ganador, menciones, finalistas confirmados por medios y equipos solo confirmados como seleccionados en Etapa 1.

El frontend debe leer `public.proposals` en runtime. `proyectos-muna/proyectos.json` funciona como dataset semilla, respaldo editorial y fuente para recargar datos, no como fuente runtime de la aplicacion publicada.

El esquema usa:

- `public`: datos que puede leer el frontend con publishable/anon key.
- `private`: votos y datos personales, no expuestos al Data API publico.
- `storage`: bucket publico para renders de propuestas.

## Tablas publicas

### `proposals`

Guarda las propuestas disponibles para votar.

Campos previstos:

- `id`: identificador estable.
- `name`: nombre de la propuesta si existe.
- `team`: equipo o autores.
- `official_status`: ganador, segundo, tercero, finalista, seleccionado etapa 1 u otro estado.
- `short_description`: descripcion breve.
- `detail`: detalle expandible.
- `image_path`: ruta en Storage o asset local.
- `source_url`: fuente.
- `is_active`: permite ocultar propuestas sin borrar datos.
- `created_at`.
- `updated_at`.

Lectura publica:

- Solo propuestas activas.
- El orden aleatorio se resuelve en frontend, no en SQL.

### `proposal_images`

Guarda las imagenes/carrusel de cada propuesta.

Campos previstos:

- `id`.
- `proposal_id`: referencia a `proposals.id`.
- `storage_bucket`: normalmente `proposal-renders`.
- `storage_path`: ruta estable dentro del bucket, por ejemplo `imagenes/01-campo-baeza-maoda/01.jpg`.
- `local_path`: ruta equivalente dentro de `proyectos-muna/` para sincronizacion.
- `alt`: texto alternativo.
- `source_url`: fuente/atribucion.
- `image_type`: tipo editorial de imagen, por ejemplo `render_exterior`, `render_interior` o `instagram_slide`.
- `credit`: credito o fuente visible.
- `sort_order`: orden del carrusel.
- `is_cover`: marca la imagen principal.
- `is_active`.
- `created_at`.
- `updated_at`.

Reglas:

- Solo puede haber una portada activa por propuesta.
- `sort_order` define el orden de visualizacion.
- Lectura publica solo para imagenes activas de propuestas activas.
- Escritura reservada a `service_role` mediante scripts/backend.

### `proposal_results`

Cache publico de resultados agregados por propuesta.

Campos previstos:

- `proposal_id`: referencia a `proposals.id`.
- `selection_count`: cantidad de veces que una propuesta fue elegida como uno de los dos favoritos.
- `updated_at`.

Esta tabla no contiene datos personales.

### `vote_stats`

Fila singleton con contadores globales.

Campos previstos:

- `id`: siempre `true`, para permitir una sola fila.
- `total_votes`: cantidad total de votos emitidos.
- `updated_at`.

### `vote_events_public`

Tabla sanitizada para prueba social y Realtime.

Esta tabla no debe contener correo, apellido, IP, user agent ni ids sensibles.

Campos previstos:

- `id`.
- `first_name_public`: primer nombre normalizado para prueba social.
- `created_at`.

Ejemplo de salida:

- `Maria acaba de votar`.
- `Juan acaba de votar`.
- `Ana acaba de votar`.

Regla:

- Si alguien escribe `Maria Fernanda Cevallos`, publicar solo `Maria`.

### `campaign_settings`

Configuracion publica minima de la campana.

Campos previstos:

- `id`: siempre `true`, para permitir una sola fila.
- `is_voting_enabled`.
- `voting_opens_at`.
- `voting_closes_at`.
- `updated_at`.

Uso:

- Mostrar contador de cierre.
- Bloquear votos fuera de la ventana definida.

## Tablas privadas

### `private.votes`

Guarda cada voto principal y los datos privados del votante.

Campos previstos:

- `id`.
- `voter_name`: nombre completo ingresado por la persona.
- `first_name_public`: primer nombre normalizado para prueba social.
- `email_normalized`: correo en minusculas y sin espacios al inicio/final.
- `proposal_1_id`: primer favorito, sin ranking.
- `proposal_2_id`: segundo favorito, sin ranking.
- `consent`: confirmacion de uso de nombre y correo.
- `ip_hash`: hash de IP, si se implementa.
- `user_agent_hash`: hash de user agent, si se implementa.
- `client_fingerprint_hash`: hash opcional de senales de navegador.
- `metadata`: senales anti-abuso no sensibles.
- `created_at`.

Reglas:

- `email_normalized` es unico.
- `proposal_1_id` y `proposal_2_id` son obligatorios.
- `proposal_1_id` y `proposal_2_id` no pueden ser iguales.
- Cada propuesta elegida cuenta igual en resultados agregados.
- No hay lectura publica de esta tabla.

## Vistas publicas

Una vista es una consulta guardada en Postgres que se puede leer como si fuera una tabla.

Las vistas publicas solo leen tablas publicas/cacheadas. No leen directamente `private.votes`, para evitar exponer accidentalmente datos privados por una vista mal configurada.

### `public_total_votes`

Devuelve el numero total de votos emitidos.

Uso:

- Mostrar prueba social: "1.248 personas ya votaron".

### `public_proposal_results`

Devuelve resultados agregados por propuesta.

Campos esperados:

- `proposal_id`.
- `proposal_name`.
- `team`.
- `image_path`.
- `selection_count`.
- `result_position`: puesto calculado por cantidad de selecciones.
- `selection_share`: proporcion respecto al total de selecciones posibles.

Uso:

- Antes de votar: mostrar top 3 blurreado, sin nombres ni imagenes claras.
- Despues de votar: mostrar resultados desbloqueados.

### `public_recent_votes`

Devuelve ultimos votos anonimizados desde `vote_events_public`.

Campos esperados:

- `first_name_public`.
- `created_at`.

Uso:

- Lista en vivo de ultimos votos.

## Automatizaciones de base de datos

### Antes de insertar voto

Normalizar y validar:

- `voter_name`: trim y espacios multiples colapsados.
- `email_normalized`: trim y minusculas.
- `first_name_public`: primera palabra del nombre normalizado.
- ventana de votacion abierta.
- consentimiento obligatorio.

### Despues de insertar voto

Actualizar en la misma transaccion:

- `vote_stats.total_votes`.
- `proposal_results.selection_count` para las dos propuestas.
- `vote_events_public` con solo el primer nombre.

## SQL inicial aplicado

Este SQL es la base del esquema inicial aplicado en Supabase.

Migraciones aplicadas:

- `20260708093520_initial_backend_schema`.
- `20260708093641_harden_initial_schema_security`.
- `20260708093906_add_server_side_vote_rpcs`.
- `20260708102849_add_proposal_images`.
- `20260708102917_add_proposal_image_metadata`.
- `20260708104235_grant_service_role_content_sync`.

Validacion: aplicado contra el proyecto Supabase `fbbsesfbyaiqwzhfemgi`. Un smoke test transaccional con `service_role` inserto votos de prueba por tabla y por RPC, actualizo contadores, publico solo el primer nombre y normalizo correos. El rollback no dejo propuestas, votos, resultados ni eventos de prueba.

Security advisors: sin hallazgos despues del hardening. Performance advisors: solo avisos informativos de indices sin uso, esperables mientras no hay trafico real.

```sql
begin;

create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon;
revoke all on schema private from authenticated;

create table if not exists public.proposals (
  id text primary key,
  name text not null check (btrim(name) <> ''),
  team text not null check (btrim(team) <> ''),
  official_status text not null default 'seleccionado_etapa_1'
    check (
      official_status in (
        'ganador',
        'segundo',
        'tercero',
        'finalista',
        'seleccionado_etapa_1',
        'mencion_honor',
        'otro'
      )
    ),
  official_rank smallint check (official_rank is null or official_rank > 0),
  short_description text,
  detail text,
  image_path text,
  source_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.proposal_results (
  proposal_id text primary key references public.proposals(id) on delete cascade,
  selection_count bigint not null default 0 check (selection_count >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.vote_stats (
  id boolean primary key default true,
  total_votes bigint not null default 0 check (total_votes >= 0),
  updated_at timestamptz not null default now(),
  constraint vote_stats_singleton check (id)
);

insert into public.vote_stats (id, total_votes)
values (true, 0)
on conflict (id) do nothing;

create table if not exists public.vote_events_public (
  id bigint generated always as identity primary key,
  first_name_public text not null check (
    btrim(first_name_public) <> ''
    and first_name_public !~ '[[:space:]]'
  ),
  created_at timestamptz not null default now()
);

create table if not exists public.campaign_settings (
  id boolean primary key default true,
  is_voting_enabled boolean not null default true,
  voting_opens_at timestamptz,
  voting_closes_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint campaign_settings_singleton check (id),
  constraint campaign_settings_valid_window check (
    voting_opens_at is null
    or voting_closes_at is null
    or voting_closes_at > voting_opens_at
  )
);

insert into public.campaign_settings (id, is_voting_enabled)
values (true, true)
on conflict (id) do nothing;

create table if not exists private.votes (
  id bigint generated always as identity primary key,
  voter_name text not null,
  first_name_public text not null,
  email_normalized text not null unique,
  proposal_1_id text not null references public.proposals(id),
  proposal_2_id text not null references public.proposals(id),
  consent boolean not null default false check (consent),
  ip_hash text,
  user_agent_hash text,
  client_fingerprint_hash text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint votes_name_not_empty check (btrim(voter_name) <> ''),
  constraint votes_first_name_not_empty check (btrim(first_name_public) <> ''),
  constraint votes_email_normalized_format check (
    email_normalized = lower(btrim(email_normalized))
    and email_normalized ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  constraint votes_distinct_proposals check (proposal_1_id <> proposal_2_id)
);

create index if not exists proposals_active_idx
  on public.proposals (is_active, created_at);

create index if not exists proposal_results_selection_count_idx
  on public.proposal_results (selection_count desc);

create index if not exists vote_events_public_created_at_idx
  on public.vote_events_public (created_at desc);

create index if not exists votes_created_at_idx
  on private.votes (created_at desc);

create index if not exists votes_proposal_1_id_idx
  on private.votes (proposal_1_id);

create index if not exists votes_proposal_2_id_idx
  on private.votes (proposal_2_id);

create index if not exists votes_ip_hash_created_at_idx
  on private.votes (ip_hash, created_at desc)
  where ip_hash is not null;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_proposals_updated_at on public.proposals;
create trigger set_proposals_updated_at
before update on public.proposals
for each row execute function public.set_updated_at();

drop trigger if exists set_campaign_settings_updated_at on public.campaign_settings;
create trigger set_campaign_settings_updated_at
before update on public.campaign_settings
for each row execute function public.set_updated_at();

create or replace function private.prepare_vote_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  voting_open boolean;
begin
  new.voter_name := regexp_replace(btrim(new.voter_name), '[[:space:]]+', ' ', 'g');
  new.email_normalized := lower(btrim(new.email_normalized));
  new.first_name_public := split_part(new.voter_name, ' ', 1);

  if new.voter_name = '' then
    raise exception 'voter_name is required';
  end if;

  if new.first_name_public = '' then
    raise exception 'first_name_public is required';
  end if;

  if new.email_normalized !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid email';
  end if;

  select
    is_voting_enabled
    and (voting_opens_at is null or now() >= voting_opens_at)
    and (voting_closes_at is null or now() <= voting_closes_at)
  into voting_open
  from public.campaign_settings
  where id = true;

  if coalesce(voting_open, false) is not true then
    raise exception 'voting is closed';
  end if;

  return new;
end;
$$;

drop trigger if exists prepare_vote_before_insert on private.votes;
create trigger prepare_vote_before_insert
before insert on private.votes
for each row execute function private.prepare_vote_before_insert();

create or replace function private.after_vote_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.vote_stats
  set total_votes = total_votes + 1,
      updated_at = now()
  where id = true;

  insert into public.proposal_results (proposal_id, selection_count, updated_at)
  values
    (new.proposal_1_id, 1, now()),
    (new.proposal_2_id, 1, now())
  on conflict (proposal_id)
  do update
  set selection_count = public.proposal_results.selection_count + excluded.selection_count,
      updated_at = now();

  insert into public.vote_events_public (first_name_public, created_at)
  values (new.first_name_public, new.created_at);

  return new;
end;
$$;

drop trigger if exists after_vote_insert on private.votes;
create trigger after_vote_insert
after insert on private.votes
for each row execute function private.after_vote_insert();

create or replace view public.public_total_votes
with (security_invoker = true)
as
select total_votes, updated_at
from public.vote_stats
where id = true;

create or replace view public.public_proposal_results
with (security_invoker = true)
as
with totals as (
  select greatest(total_votes * 2, 1) as total_possible_selections
  from public.vote_stats
  where id = true
)
select
  p.id as proposal_id,
  p.name as proposal_name,
  p.team,
  p.official_status,
  p.official_rank,
  p.short_description,
  p.image_path,
  coalesce(r.selection_count, 0) as selection_count,
  row_number() over (
    order by coalesce(r.selection_count, 0) desc, p.name asc, p.id asc
  ) as result_position,
  round(
    coalesce(r.selection_count, 0)::numeric
    / (select total_possible_selections from totals),
    4
  ) as selection_share,
  greatest(coalesce(r.updated_at, p.updated_at), p.updated_at) as updated_at
from public.proposals p
left join public.proposal_results r on r.proposal_id = p.id
where p.is_active;

create or replace view public.public_recent_votes
with (security_invoker = true)
as
select id, first_name_public, created_at
from public.vote_events_public;

alter table public.proposals enable row level security;
alter table public.proposal_results enable row level security;
alter table public.vote_stats enable row level security;
alter table public.vote_events_public enable row level security;
alter table public.campaign_settings enable row level security;
alter table private.votes enable row level security;

drop policy if exists "Service role can read private votes" on private.votes;
create policy "Service role can read private votes"
on private.votes
for select
to service_role
using (true);

drop policy if exists "Service role can insert private votes" on private.votes;
create policy "Service role can insert private votes"
on private.votes
for insert
to service_role
with check (true);

drop policy if exists "Public can read active proposals" on public.proposals;
create policy "Public can read active proposals"
on public.proposals
for select
to anon, authenticated
using (is_active);

drop policy if exists "Public can read proposal results" on public.proposal_results;
create policy "Public can read proposal results"
on public.proposal_results
for select
to anon, authenticated
using (true);

drop policy if exists "Public can read vote stats" on public.vote_stats;
create policy "Public can read vote stats"
on public.vote_stats
for select
to anon, authenticated
using (true);

drop policy if exists "Public can read recent vote events" on public.vote_events_public;
create policy "Public can read recent vote events"
on public.vote_events_public
for select
to anon, authenticated
using (true);

drop policy if exists "Public can read campaign settings" on public.campaign_settings;
create policy "Public can read campaign settings"
on public.campaign_settings
for select
to anon, authenticated
using (true);

grant usage on schema public to anon, authenticated;
grant select on
  public.proposals,
  public.proposal_results,
  public.vote_stats,
  public.vote_events_public,
  public.campaign_settings,
  public.public_total_votes,
  public.public_proposal_results,
  public.public_recent_votes
to anon, authenticated;

grant select on
  public.proposals,
  public.campaign_settings
to service_role;

grant select, update on public.vote_stats to service_role;
grant select, insert, update on public.proposal_results to service_role;
grant select, insert on public.vote_events_public to service_role;
grant usage, select on all sequences in schema public to service_role;

grant usage on schema private to service_role;
grant select, insert on private.votes to service_role;
grant usage, select on all sequences in schema private to service_role;

revoke all on schema private from anon, authenticated;
revoke all on private.votes from anon, authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'proposal-renders',
  'proposal-renders',
  true,
  10485760,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id)
do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read proposal renders" on storage.objects;

revoke execute on function public.rls_auto_enable() from public;
revoke execute on function public.rls_auto_enable() from anon;
revoke execute on function public.rls_auto_enable() from authenticated;

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  )
  and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'vote_events_public'
  ) then
    alter publication supabase_realtime add table public.vote_events_public;
  end if;
end $$;

create or replace function public.submit_vote(
  p_voter_name text,
  p_email text,
  p_proposal_1_id text,
  p_proposal_2_id text,
  p_consent boolean default true,
  p_ip_hash text default null,
  p_user_agent_hash text default null,
  p_client_fingerprint_hash text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns table (
  first_name_public text,
  total_votes bigint
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  inserted_vote private.votes%rowtype;
begin
  insert into private.votes (
    voter_name,
    first_name_public,
    email_normalized,
    proposal_1_id,
    proposal_2_id,
    consent,
    ip_hash,
    user_agent_hash,
    client_fingerprint_hash,
    metadata
  )
  values (
    p_voter_name,
    '',
    p_email,
    p_proposal_1_id,
    p_proposal_2_id,
    p_consent,
    p_ip_hash,
    p_user_agent_hash,
    p_client_fingerprint_hash,
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning * into inserted_vote;

  return query
  select inserted_vote.first_name_public, vs.total_votes
  from public.vote_stats vs
  where vs.id = true;
exception
  when unique_violation then
    raise exception 'Este correo ya fue usado para votar'
      using errcode = '23505';
end;
$$;

create or replace function public.check_vote_by_email(p_email text)
returns table (has_voted boolean)
language plpgsql
security invoker
set search_path = ''
as $$
begin
  return query
  select exists (
    select 1
    from private.votes v
    where v.email_normalized = lower(btrim(p_email))
  ) as has_voted;
end;
$$;

revoke execute on function public.submit_vote(text, text, text, text, boolean, text, text, text, jsonb) from public;
revoke execute on function public.submit_vote(text, text, text, text, boolean, text, text, text, jsonb) from anon;
revoke execute on function public.submit_vote(text, text, text, text, boolean, text, text, text, jsonb) from authenticated;
grant execute on function public.submit_vote(text, text, text, text, boolean, text, text, text, jsonb) to service_role;

revoke execute on function public.check_vote_by_email(text) from public;
revoke execute on function public.check_vote_by_email(text) from anon;
revoke execute on function public.check_vote_by_email(text) from authenticated;
grant execute on function public.check_vote_by_email(text) to service_role;

commit;
```

## Funciones RPC server-side

Estas funciones viven en el schema `public` para que sean accesibles por la Data API, pero solo tienen permiso de ejecucion para `service_role`.

No deben llamarse desde el navegador. El frontend debe llamar a un endpoint server-side de la app, y ese endpoint debe llamar estas RPCs usando la service key guardada como secreto.

### `public.submit_vote`

Registra un voto.

Parametros:

- `p_voter_name`.
- `p_email`.
- `p_proposal_1_id`.
- `p_proposal_2_id`.
- `p_consent`.
- `p_ip_hash`.
- `p_user_agent_hash`.
- `p_client_fingerprint_hash`.
- `p_metadata`.

Respuesta:

- `first_name_public`.
- `total_votes`.

### `public.check_vote_by_email`

Permite el flujo "Ya votaste? Mira el ranking" sin guardar el correo consultado.

Parametros:

- `p_email`.

Respuesta:

- `has_voted`.

## Flujo para "Ya votaste? Mira el ranking"

Este flujo permite que una persona que ya voto vuelva a desbloquear el ranking ingresando su correo.

Reglas:

- Recibir correo electronico.
- Normalizarlo igual que en el voto:
  - `trim`.
  - minusculas.
- Verificar si existe un voto con ese `email_normalized`.
- Si existe, responder que el ranking puede desbloquearse.
- Si no existe, responder que no se encontro voto para ese correo.
- No crear voto.
- No crear evento publico.
- No guardar el correo consultado como dato persistente.

Comportamiento esperado en frontend:

- Si no existe voto, el frontend puede conservar ese correo localmente para precargarlo en el popup de registro.
- Ese correo solo se guarda en backend si la persona completa el voto.

## Flujo de guardado de voto

1. Frontend valida que haya exactamente dos favoritos.
2. Frontend pide nombre y correo.
3. Backend normaliza correo:
   - `trim`.
   - minusculas.
4. Backend obtiene primer nombre publico:
   - `trim`.
   - colapsar espacios multiples.
   - cortar en la primera palabra.
5. Backend intenta crear fila en `private.votes`.
6. Si `email_normalized` ya existe, responder error: `Este correo ya fue usado para votar`.
7. Backend inserta una fila en `private.votes`.
8. Triggers actualizan `vote_stats`, `proposal_results` y `vote_events_public`.
9. Frontend muestra confirmacion, resultados desbloqueados e imagen compartible.

## Storage

Bucket previsto:

- `proposal-renders`.

Configuracion:

- Publico.
- Usar imagenes optimizadas `.webp` cuando sea posible.
- Guardar solo renders/propuestas, no datos personales.
- No crear una policy amplia de lectura sobre `storage.objects`; el frontend debe usar las URLs publicas conocidas desde `image_path`, sin listar todo el bucket.

No guardar imagenes compartibles de usuarios en el MVP. Generarlas en el navegador.

## Sincronizacion de contenido

El frontend publicado debe leer propuestas e imagenes desde Supabase. El JSON local queda como fuente semilla/auditoria.

Script local:

```bash
node scripts/sync-supabase-content.mjs --dry-run --skip-upload
node scripts/sync-supabase-content.mjs
```

Requisitos:

- `PUBLIC_SUPABASE_URL` o `SUPABASE_URL`.
- `SUPABASE_SERVICE_ROLE_KEY` o `SUPABASE_SECRET_KEY`.
- `SUPABASE_STORAGE_BUCKET=proposal-renders`.

El script:

- Lee `proyectos-muna/proyectos.json`.
- Hace upsert de las 20 filas de `public.proposals`.
- Hace upsert de las 69 filas de `public.proposal_images`.
- Sube las imagenes locales a Supabase Storage con `x-upsert: true`.

No usar claves secretas en el frontend. Este script debe correrse localmente o en CI seguro.

## Capa server-side

La capa server-side vive en `functions/api/` y esta pensada para Cloudflare Pages Functions. No contiene UI y puede integrarse con el prototipo visual cuando este listo.

Endpoints:

- `GET /api/proposals`: devuelve campana, total de votos y las 20 propuestas activas con imagenes/carrusel.
- `GET /api/results`: devuelve top 3 bloqueado antes de votar; si la votacion esta cerrada, devuelve resultados completos.
- `GET /api/recent-votes?limit=10`: devuelve ultimos votos anonimizados con solo primer nombre.
- `POST /api/vote`: valida nombre, correo, dos propuestas distintas y consentimiento; llama `public.submit_vote` con secret key server-side; devuelve ranking desbloqueado.
- `POST /api/check-vote`: verifica si un correo ya voto; si existe, devuelve ranking desbloqueado.

Variables requeridas en Cloudflare Pages:

- `PUBLIC_SUPABASE_URL`.
- `PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY`.
- `VOTE_HASH_SALT`.
- `ALLOWED_ORIGINS`, opcional si API y frontend viven en el mismo dominio.

Pruebas:

```bash
npm test
npm run test:api:live
```

La suite mockeada cubre el flujo de voto sin escribir en Supabase. El smoke live valida lecturas reales y errores seguros, pero no registra votos reales.

## Seguridad y permisos

- Activar RLS en tablas privadas.
- No permitir lectura publica de `votes`.
- No permitir lectura publica de correos.
- Permitir lectura publica solo de:
  - propuestas activas,
  - resultados agregados,
  - total de votos,
  - eventos publicos anonimizados.
- Las inserciones de votos deben pasar por backend/server-side o una funcion controlada para aplicar validaciones y reducir abuso.
- No confiar solo en validaciones de frontend.

## Anti-abuso inicial

Medidas MVP:

- Un voto por correo normalizado.
- Cloudflare Turnstile validado en servidor antes de registrar votos.
- Bloqueo suave en navegador con `localStorage`.
- Hash de IP y user agent para detectar patrones.
- Rate limit en endpoint de voto si despues hace falta subir la proteccion.

Medidas si hay abuso:

- Limites por IP hash por ventana de tiempo.
- Revision manual de correos sospechosos.

## Pendientes

- Completar carga runtime de las 20 propuestas desde Supabase, incluyendo imagenes en Storage.
- Confirmar si los resultados agregados se muestran con conteo exacto o porcentaje.
- Cierre configurado: 15 de julio de 2026 a las 23:59 UTC-5 (`2026-07-16 04:59:00Z` en Supabase).
- Confirmar si `email_normalized` basta para contacto/control de duplicados o si se agrega un hash adicional antes del lanzamiento.
- Definir si se necesita panel de administracion o si se cargan propuestas por SQL/CSV.
