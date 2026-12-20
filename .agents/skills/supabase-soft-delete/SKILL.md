---
name: supabase-soft-delete
description: Usar al crear o cambiar tablas y consultas de usuarios en Supabase.
---

# Soft delete en Supabase

Eliminar un usuario es escribir `eliminado_en`. La fila nunca se borra.

## Esquema mínimo

| Columna | Tipo | Nota |
| :--- | :--- | :--- |
| `id` | `uuid` | `primary key default gen_random_uuid()` |
| `nombre` | `text` | `not null`, longitud acotada |
| `correo` | `text` | `not null`, normalizado a minúsculas, formato válido |
| `pais` | `text` | `not null`, longitud acotada |
| `estatus` | `text` | `not null`, solo `'activo'` o `'no activo'` |
| `creado_en` | `timestamptz` | `not null default now()` |
| `actualizado_en` | `timestamptz` | `not null default now()`, se actualiza en cada escritura |
| `eliminado_en` | `timestamptz` | `null` = activo |

## Entorno

Este proyecto **no** usa el stack local con Docker. No hay base de datos local ni `supabase start`:
las migraciones se aplican **siempre** al proyecto remoto linked, con `supabase db push --remote`.
Un `supabase db push` sin `--remote` apunta al entorno local y aquí no sirve.

## Pasos

1. Crea el cambio con `supabase migration new <snake_case>`. Nunca edites una migración ya aplicada.
2. Índice único **parcial**, para poder reutilizar el correo después de un soft delete:
   `create unique index ... on users (correo) where eliminado_en is null;`
   (`correo` se guarda ya normalizado con un `check`, así que el índice no necesita `lower()`).
   La BD permite reutilizar el correo de un usuario oculto, pero el servicio no: busca por
   `correo` **sin** filtrar `eliminado_en` y responde 409 si hay cualquier coincidencia.
3. Bloquea el borrado físico en dos capas:
   - `revoke delete on users from anon, authenticated, service_role;`
   - trigger `before delete` que lance excepción.
   Verifica que el `REVOKE` afecta también a `service_role`; el trigger es la garantía real.
4. RLS activa y **deny by default**: sin políticas para `anon`/`authenticated`. Si algún día se
   añade una política de lectura, debe llevar `using (eliminado_en is null)`.
5. Filtro obligatorio en el repositorio: `where eliminado_en is null` en toda lectura. `/api` usa
   la clave secreta y `service_role` salta RLS, así que RLS no sustituye este filtro.
6. Aplica con `supabase db push --remote` y confirma el resultado. Nunca `supabase db push` a secas:
   sin `--remote` el CLI apunta al stack local, que este proyecto no usa.

## Anti-ejemplos

- `.delete()` o `DELETE FROM users`.
- `select *` sin `eliminado_en is null`.
- RLS desactivada "para probar".
- `drop` o `truncate` sobre `users`.
- Dar de alta un correo que ya existe en un usuario oculto sin devolver 409.
