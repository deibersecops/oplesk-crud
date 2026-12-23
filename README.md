# Oplesk — CRUD de usuarios con IA

CRUD de usuarios con datos ficticios sobre **Vercel Functions**, **Supabase Postgres** y una
vista estática, sin framework de frontend. El proyecto es la entrega del hack CRUD con IA:
arquitectura por capas, soft delete en tres capas, tests sin base real, Sentry sin PII y
CI/CD con deploy solo desde `main`.

## Stack

| Pieza | Uso |
| :--- | :--- |
| Vercel Functions (`/api`, runtime **Node**) | Validación de forma y traducción a HTTP |
| Supabase Postgres | Tabla `users` con soft delete y RLS |
| zod | Validación en servidor |
| HTML + JS estático (`/public`) | Vista del CRUD; solo `fetch` a `/api` |
| Vitest | Tests unitarios y de endpoints |
| ESLint | Reglas de estilo y guardas de soft delete |
| GitHub Actions | Lint + tests y deploy con `needs: test` |
| Sentry | Errores 500 del servidor y del navegador, sin PII |
| Engram | Memoria de decisiones del proyecto |

## Arquitectura

```
navegador (/public) → /api (validación + HTTP) → lib/users/service → lib/users/repository → Supabase
```

- `/api` no contiene SQL ni reglas de negocio: valida la forma y traduce a códigos HTTP.
- La lógica vive en `lib/` y el repositorio se inyecta, así que los tests usan un doble en
  memoria (`tests/api/fake-repository.ts`) sin tocar Supabase ni la red.
- El navegador nunca importa `@supabase/supabase-js` ni recibe claves.

## API

| Método | Ruta | Respuestas |
| :--- | :--- | :--- |
| `GET` | `/api/users` | 200, 500 |
| `POST` | `/api/users` | 201, 400, 409, 500 |
| `GET` | `/api/users/:id` | 200, 400, 404, 500 |
| `PATCH` | `/api/users/:id` | 200, 400, 404, 409, 500 |
| `DELETE` | `/api/users/:id` | 204, 400, 404, 500 |
| `GET` | `/api/sentry-config` | 200 (config pública del navegador) |
| `*` | `/api/simular-error` | 500 fuera de producción; 404 en producción |

Errores siempre con `{ "error": "<codigo>" }`, sin detalles internos.

## Soft delete

Eliminar es escribir `eliminado_en`; la fila nunca se borra. Hay tres capas:

1. **Código:** ESLint bloquea `.delete()` y `deleteMany`, y un test guardián revisa `api/` y `lib/`.
2. **Privilegios:** `REVOKE DELETE` a `anon`, `authenticated` y `service_role`.
3. **Base de datos:** trigger `BEFORE DELETE` (y `BEFORE TRUNCATE`) que lanza excepción.

Toda lectura filtra `eliminado_en is null` en el repositorio: `/api` usa la clave secreta y
`service_role` salta RLS, así que RLS no sustituye ese filtro.

## Puesta en marcha

Requisitos: Node 20 o superior, Vercel CLI y el CLI de Supabase (solo para migraciones).

```bash
npm ci
npm run lint
npm run test:unit
npm run test:api
npm run dev:vercel   # vista + /api en local
```

Variables de entorno (solo nombres; los valores van en Vercel o en tu shell, nunca al repo):

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY` (clave secreta; solo en el servidor)
- `SENTRY_DSN` (opcional; sin ella Sentry no se inicializa)

`.env.example` lista los nombres y los tests comprueban que no tenga valores.

## Base de datos

- Migraciones en `supabase/migrations/`; cada cambio va en una migración nueva.
- Semilla con datos ficticios en `supabase/seed.sql` (dominios `example.com` / `example.org`).
- Despliegue del esquema: `supabase db push --remote` contra el proyecto enlazado.

## CI/CD

`.github/workflows/ci.yml` ejecuta lint y las dos suites en cada push y PR. El job `deploy`
depende de `test`, corre solo en `push` a `main` y despliega con `vercel deploy --prebuilt --prod`.
El auto-deploy de Vercel está desactivado en `vercel.json` (`git.deploymentEnabled: false`),
así que sin tests en verde no hay despliegue.

## Flujo de trabajo

GitFlow: `feature/*` desde `develop` y PR a `develop`; solo `release/*` y `hotfix/*` llegan a
`main`. Reglas completas en `AGENTS.md` y el plan por fases en `PLAYBOOK.md`.

## Sentry sin PII

- Servidor: `dataCollection` con toda la recolección personal en off y `beforeSend` que
  reemplaza correos por `[EMAIL]`; `flush(2000)` antes de responder un 500.
- Navegador: Loader oficial, `sendDefaultPii: false`, `dataCollection` y el mismo filtro.
- `/api/simular-error` y la tarjeta de pruebas quedan desactivados en producción (v1.0.1).
