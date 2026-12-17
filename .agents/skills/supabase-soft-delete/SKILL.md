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
| `correo` | `text` | `not null`, normalizado a minúsculas |
| `rol` | `text` | `not null` con default |
| `creado_en` | `timestamptz` | `not null default now()` |
| `actualizado_en` | `timestamptz` | `not null default now()`, se actualiza en cada escritura |
| `eliminado_en` | `timestamptz` | `null` = activo |

## Pasos

1. Crea el cambio con `supabase migration new <snake_case>`. Nunca edites una migración ya aplicada.
2. Índice único **parcial**, para poder reutilizar el correo después de un soft delete:
   `create unique index ... on usuarios (lower(correo)) where eliminado_en is null;`
3. Bloquea el borrado físico en dos capas:
   - `revoke delete on usuarios from anon, authenticated, service_role;`
   - trigger `before delete` que lance excepción.
   Verifica que el `REVOKE` afecta también a `service_role`; el trigger es la garantía real.
4. RLS activa y **deny by default**: sin políticas para `anon`/`authenticated`. Si algún día se
   añade una política de lectura, debe llevar `using (eliminado_en is null)`.
5. Filtro obligatorio en el repositorio: `where eliminado_en is null` en toda lectura. `/api` usa
   la clave secreta y `service_role` salta RLS, así que RLS no sustituye este filtro.
6. Aplica con `supabase db push` y confirma el resultado.

## Anti-ejemplos

- `.delete()` o `DELETE FROM usuarios`.
- `select *` sin `eliminado_en is null`.
- RLS desactivada "para probar".
- `drop` o `truncate` sobre `usuarios`.
- Omitir el índice parcial: dar de alta un correo ya eliminado falla.
