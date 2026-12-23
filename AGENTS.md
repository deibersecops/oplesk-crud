# Proyecto: CRUD de usuarios (supabase init)

Hack CRUD con IA. CRUD de usuarios con datos ficticios, sin framework de frontend,
sobre Vercel Functions y Supabase.

## Stack
- Vercel Functions en `/api` con TypeScript, runtime **Node** (no Edge).
- Supabase Postgres. El navegador nunca habla con la base de datos.
- Frontend: HTML + JS estático en `/public`; solo `fetch` a `/api`.
- Vitest (unitarios y endpoints), ESLint, GitHub Actions, Sentry, Langfuse, Engram.

## Arquitectura
```
navegador (/public) → /api (validación + HTTP) → lib/servicio → lib/repositorio → Supabase
```
- `/api` no contiene SQL ni reglas de negocio: valida la forma y traduce a códigos HTTP.
- La lógica y el acceso a datos viven en `lib/`, para poder testearlos sin red ni base real.
- El navegador nunca importa `@supabase/supabase-js` ni recibe claves.

## Comandos
Disponibles cuando exista el scaffolding (`package.json`):
`npm run lint` | `npm run test:unit` | `npm run test:api` | `vercel dev`

## Reglas

### Datos y soft delete
- Eliminar es **soft delete**: se escribe `eliminado_en`, nunca se borra la fila.
- Prohibido `DELETE` y `.delete()` sobre `users`, en tres capas:
  1. Código: sin `.delete()` ni `DELETE FROM users`.
  2. Privilegios: `REVOKE DELETE ON users` a `anon`, `authenticated` y `service_role`.
  3. Base de datos: trigger `BEFORE DELETE` que lanza excepción.
- Toda lectura filtra `eliminado_en is null`. Es obligatorio en el repositorio: `/api` usa la
  clave secreta y `service_role` salta RLS, así que RLS no sustituye este filtro.
- `correo` es único solo entre activos: índice único parcial `WHERE eliminado_en IS NULL`.
- Todo cambio de esquema va en una migración nueva; nunca se edita una migración ya aplicada.

### Seguridad
- La clave secreta de Supabase solo existe en el servidor, leída de variables de entorno.
- No leas ni imprimas archivos `.env`. Nunca pegues valores de claves en código, logs, tests ni commits.
- Validación siempre en servidor (zod). El cliente no es de fiar.
- Datos ficticios. Si ves `[EMAIL]`, es un dato redactado: no lo copies al código.

### Errores y observabilidad
- Errores al cliente: `{ "error": "<codigo>" }`. Sin mensajes de Postgres, sin stack, sin detalles internos.
- Los 500 se reportan a Sentry sin datos personales: `sendDefaultPii: false`, sin `event.user`,
  sin `event.request.data`, `correo` redactado en `beforeSend`. `flush` antes de responder.
- Logs: solo `id` y código de estado. Nunca correo ni cuerpo de la petición.
- Langfuse solo para trazas de desarrollo/agente. `/api` no envía nada a Langfuse.

### Flujo de trabajo
- GitFlow: `feature/*` desde `develop`; PR a `develop`. Solo `release/*` y `hotfix/*` llegan a
  `main`. Nunca commit directo en `main` ni `develop`.
- Deploy solo desde `main` y solo si lint, tests unitarios y tests de endpoints pasan.
- Dependencias aprobadas: typescript, eslint, vitest, @supabase/supabase-js, zod, @sentry/node,
  langfuse. Cualquier otra se pregunta antes.
- Dependencias de desarrollo aprobadas (fase 7): `@eslint/js`, `typescript-eslint` y `@types/node`,
  necesarias para el flat config de ESLint y los tipos de Node.
- No desactives ni borres tests para que pase el CI.
- Antes de dar una tarea por terminada, ejecuta lint y tests y muestra el resultado.
- Al abrir sesión, `mem_context` en Engram. Cada decisión, `mem_save`. Al cerrar, `mem_session_summary`.
