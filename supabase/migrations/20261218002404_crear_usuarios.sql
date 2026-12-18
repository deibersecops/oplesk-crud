-- Fase 2 (Datos) — tabla `users` con soft delete.
-- Regla de oro: toda lectura normal excluye registros con `eliminado_en` no nulo, y eliminar
-- es actualizar `eliminado_en`, NUNCA un DELETE físico. El DELETE está bloqueado por privilegios
-- (REVOKE) y por trigger.
--
-- Entorno: no hay stack local con Docker. Esta migración se aplica al proyecto remoto linked
-- con `supabase db push --remote`.

create table public.users (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  correo text not null,
  pais text not null,
  estatus text not null default 'activo',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  eliminado_en timestamptz,
  constraint users_nombre_no_vacio check (btrim(nombre) <> ''),
  -- `correo` se guarda normalizado; así el índice único por `correo` cubre también las
  -- diferencias de mayúsculas y espacios.
  constraint users_correo_normalizado check (correo = lower(btrim(correo))),
  constraint users_correo_formato check (correo ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$'),
  constraint users_pais_no_vacio check (btrim(pais) <> ''),
  constraint users_estatus_valido check (estatus in ('activo', 'no activo'))
);

-- Único solo entre visibles: un correo liberado por un soft delete puede volver a registrarse
-- a nivel de base de datos. La política de negocio se decide en la capa de servicio (ver abajo).
create unique index users_correo_visible_uidx
  on public.users (correo)
  where eliminado_en is null;

-- `actualizado_en` se refresca en cada escritura.
create or replace function public.users_toca_actualizado_en()
returns trigger
language plpgsql
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger users_set_actualizado_en
  before update on public.users
  for each row
  execute function public.users_toca_actualizado_en();

-- Capa 2 del soft delete: bloqueo del borrado físico en la base de datos.
create or replace function public.users_bloquea_delete_fisico()
returns trigger
language plpgsql
as $$
begin
  raise exception 'DELETE fisico prohibido en users: usar eliminado_en'
    using errcode = 'restrict_violation';
end;
$$;

create trigger users_sin_delete_fisico
  before delete on public.users
  for each row
  execute function public.users_bloquea_delete_fisico();

-- Un TRUNCATE también sería un borrado físico; se bloquea igual.
create trigger users_sin_truncate
  before truncate on public.users
  for each statement
  execute function public.users_bloquea_delete_fisico();

-- RLS activa y deny by default: sin políticas, `anon` y `authenticated` no ven ni escriben nada.
-- El navegador nunca habla con la base de datos; solo `/api` con la clave secreta.
alter table public.users enable row level security;

-- Privilegios mínimos. La API usa la clave secreta (rol `service_role`), que salta RLS:
-- por eso el filtro `eliminado_en is null` es obligatorio en el repositorio.
revoke all on table public.users from anon, authenticated;
revoke delete on table public.users from service_role;
grant select, insert, update on table public.users to service_role;

comment on table public.users is
  'Usuarios del CRUD. Soft delete: toda lectura normal excluye filas con eliminado_en no nulo; eliminar es actualizar eliminado_en, nunca DELETE fisico.';

comment on column public.users.eliminado_en is
  'null = visible. No nulo = oculto por soft delete.';

-- CASO: el correo ya existe en un usuario oculto (eliminado_en no nulo).
-- El índice único es parcial, así que la base de datos NO impide reutilizar ese correo.
-- Decisión por defecto: responder 409 conflict y no permitir el alta.
-- Por qué:
--   1. Identidad: dos filas con el mismo correo (una oculta, otra visible) rompen la
--      suposición de "un correo = una persona" en listados, búsquedas y futuras restauraciones.
--   2. Restaurar el usuario oculto chocaría con el nuevo dueño del correo; el conflicto se
--      traslada a un momento peor.
--   3. Es reversible: si se decide permitir la reutilización, se cambia en la capa de servicio
--      sin tocar el esquema; al revés (permitir y luego prohibir) ya habría datos duplicados.
-- Implementación en fase 3: antes del insert, buscar por `correo` SIN filtrar `eliminado_en`;
-- si hay cualquier coincidencia, devolver { "error": "conflicto" } con HTTP 409.
