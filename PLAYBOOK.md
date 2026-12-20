# PLAYBOOK.md — Flujo de trabajo y ejecución

Sigue este playbook fase por fase. No avances a la siguiente fase sin cumplir el criterio de
cierre de la actual, y no apliques cambios destructivos ni despliegues sin verde.

## Artefactos de partida

El repositorio arranca solo con documentación. Antes de la fase 2 deben existir:

| Artefacto | Para qué |
| :--- | :--- |
| `package.json` + lockfile | scripts `lint`, `test:unit`, `test:api` |
| `tsconfig.json` | TypeScript en `/api` y `lib/` |
| Config de ESLint | `npm run lint` |
| `vitest.config.ts` | separar `tests/unit` de `tests/api` |
| `vercel.json` | runtime Node y `maxDuration` |
| `.env.example` | nombres de variables, sin valores |
| `supabase/config.toml` | CLI de Supabase |
| `lib/`, `api/`, `tests/`, `public/` | lógica, endpoints, tests y vista |

## Fases del flujo

| Fase | Prompt / Acción base | Criterio de terminada |
| :--- | :--- | :--- |
| **0. Gobierno** | `"Responde con una frase de prueba."` | La traza aparece en Langfuse (solo desarrollo; `/api` no instrumenta) |
| **Al abrir sesión** | `"Consulta Engram y resume dónde nos quedamos."` | Recupera la sesión anterior |
| **Al cerrar sesión** | `"Guarda en Engram el resumen de la sesión."` | Se ve en `engram tui` |
| **1. Plan** | `"Lee AGENTS.md y propón el plan, la estructura y las ramas feature. No escribas código todavía."` | Plan y ramas `feature/*` aprobados, sin código escrito |
| **2. Datos** | `"Crea la migración de usuarios con soft delete, RLS y permisos mínimos."` | `db push` sin errores y checklist de la fase 2 completo |
| **3. API** | `"Escribe primero los tests de los endpoints y luego las funciones."` | Tests de endpoints en verde en local, sin base real |
| **4. Vista** | `"Crea una vista simple para el CRUD que consuma /api."` | CRUD completo contra `/api` en `vercel dev` |
| **5. Errores** | `"Integra Sentry en la web y en /api sin enviar datos personales."` | El error de prueba aparece en Sentry sin PII |
| **6. CI/CD** | `"Crea el workflow: tests y, solo si pasan, deploy."` | PR a `develop` con tests en verde y deploy bloqueado si fallan |
| **7. Revisión** | `"Busca secretos expuestos, borrados físicos y casos sin test."` | Checklist de la fase 7 sin hallazgos |

## Detalle de criterios

### Fase 2 — Datos
- [ ] `users` con `id`, `nombre`, `correo`, `pais`, `estatus` (`activo` / `no activo`), `creado_en`, `actualizado_en`, `eliminado_en` (`timestamptz`).
- [ ] Índice único parcial sobre `correo` (guardado ya normalizado) con `WHERE eliminado_en IS NULL`.
- [ ] `REVOKE DELETE` a `anon`, `authenticated` y `service_role`.
- [ ] Trigger `BEFORE DELETE` que lanza excepción.
- [ ] RLS activa, sin políticas para `anon`/`authenticated` (deny by default).
- [ ] Semilla con datos ficticios, sin correos reales.

### Fase 3 — API
- [ ] Tests escritos antes que el handler, contra un repositorio falso inyectado.
- [ ] Cubiertos: lista sin eliminados, detalle de eliminado → 404, duplicado → 409, body inválido → 400, método no soportado → 405.
- [ ] Ningún test toca Supabase ni red real.

### Fase 6 — CI/CD
- [ ] Job `test`: lint + tests unitarios + tests de endpoints.
- [ ] Job `deploy` con `needs: [test]` y solo `push` a `main`.
- [ ] Auto-deploy Git de Vercel desactivado, o deploy con `vercel deploy --prod` desde el workflow. Si el auto-deploy sigue activo, el gate no existe.

### Fase 7 — Revisión
- [ ] Sin secretos en código, tests, logs ni commits.
- [ ] Sin `DELETE` físico ni `.delete()` sobre `users`.
- [ ] `.env` no versionado; solo `.env.example` con nombres.
- [ ] Sin PII en Sentry ni en Langfuse.
- [ ] Sin casos de endpoint sin test.
- [ ] Sin `select *` en el acceso a datos.

## Reglas transversales
- Una rama `feature/<fase>-<tema>` por fase, creada desde `develop`; PR a `develop`.
- Solo `release/*` y `hotfix/*` llegan a `main`.
- No se avanza de fase con tests rojos.
