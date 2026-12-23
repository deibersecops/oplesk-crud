# oplesk-crud · CRUD de usuarios serverless con desarrollo asistido por IA gobernada

> Aplicación full-stack serverless para la gestión de usuarios, construida con **TypeScript** sobre **Vercel Functions** y **Supabase (Postgres)**, con **CI/CD en GitHub Actions**, observabilidad de punta a punta (**Sentry** + **Langfuse**) y un proceso de desarrollo dirigido por un **agente de código con IA** bajo reglas estrictas de gobierno: modelo único, retención cero de datos, redacción de correos y memoria persistente del agente.

**Demo en producción:** https://oplesk-crud-kohl.vercel.app/ · **Autor/a:** Deiber Lucena

---

## Resumen

`oplesk-crud` es un CRUD de usuarios completo (crear, listar, ver, editar y eliminar) con una vista web ligera y una API serverless. El proyecto demuestra tres cosas a la vez:

1. **Ingeniería de software sólida:** arquitectura por capas, borrado lógico (soft delete), validación en servidor, tests de unidad y de endpoints, y un pipeline que bloquea el despliegue si algo falla.
2. **Operación y observabilidad reales:** monitoreo de errores con Sentry sin datos personales, trazas de coste y latencia del agente con Langfuse, versionado semántico con GitFlow y despliegues condicionados desde `main`.
3. **Desarrollo asistido por IA con gobierno:** el código se construyó junto a un agente (OpenCode) restringido a un único modelo con Zero Data Retention, correos redactados en tránsito, contrato de trabajo en `AGENTS.md`/`PLAYBOOK.md`/skills y memoria persistente exportada al repositorio (`.engram/`).

## Funcionalidades

- Alta, listado, detalle, edición y baja de usuarios desde una vista web sin frameworks.
- **Soft delete:** la baja nunca borra el registro; lo marca con `eliminado_en` y lo oculta de la vista y de las lecturas normales.
- Distinción clara entre **estatus** (`activo` / `no activo`) y **eliminación**: un usuario no activo sigue siendo visible.
- Validación en servidor de formato de correo, campos obligatorios y estatus permitido.
- Detección de correos duplicados entre usuarios visibles (`409`), con regla explícita y documentada para correos que ya existen en usuarios ocultos.
- Manejo de errores HTTP consistente (`200`, `201`, `204`, `400`, `404`, `409`, `500`) con mensajes seguros para el cliente.

## Arquitectura

```mermaid
flowchart LR
    NAV["Navegador\n(vista estática)"] -->|HTTPS /api| FN["Vercel Functions\n(TypeScript, Node runtime)"]
    FN --> SVC["lib/users · service\nreglas de negocio y validación"]
    SVC --> REPO["lib/users · repository\nacceso a datos inyectable"]
    REPO --> DB[("Supabase\nPostgres + RLS")]
    FN --> SEN["Sentry\n(errores serverless)"]
    NAV --> SEN
    IA["Agente de código\n(OpenRouter, modelo único)"] -.->|Broadcast con Privacy Mode| LF["Langfuse\n(trazas, tokens, coste)"]
```

Principios de diseño:

- **El navegador nunca habla con la base de datos:** todo acceso a datos pasa por `/api`.
- **Handlers finos en `/api`:** cada archivo exporta un handler por método HTTP; la lógica de negocio y el acceso a datos viven en `lib/`, lo que permite probar los endpoints **sin tocar una base real** (el repositorio se inyecta y se mockea).
- **Esquema versionado:** todo cambio de base de datos es una migración nueva en `supabase/migrations/`.

## Stack tecnológico

| Capa | Tecnología | Rol |
|---|---|---|
| Frontend | HTML, CSS y JavaScript vanilla (estáticos en Vercel) | Vista del CRUD, sin dependencias ni CDNs |
| Backend | TypeScript en Vercel Functions (runtime Node) | API serverless en `/api` |
| Validación | zod (esquemas en `lib/users`) | Validación en servidor de forma y formato de cada campo |
| Base de datos | Supabase (Postgres) con Row Level Security | Persistencia con soft delete y permisos mínimos |
| CI/CD | GitHub Actions + Vercel CLI | Tests gateados y deploy solo desde `main` |
| Calidad | ESLint + Vitest | Linter, tests unitarios y de endpoints |
| Errores | Sentry (SDK Node y Browser) | Captura de fallos inesperados sin datos personales |
| Observabilidad de IA | Langfuse vía OpenRouter Broadcast | Trazas, tokens, coste y latencia del agente |
| Gateway de IA | OpenRouter con guardrail y preset propios | Modelo único, ZDR, redacción de correos |
| Memoria del agente | Engram | Decisiones persistidas entre sesiones (`.engram/`) |
| Entorno del agente | Herdr (escritorio y móvil por SSH) | Operación del agente desde cualquier dispositivo |

## Modelo de datos y soft delete

Tabla `users`:

| Columna | Detalle |
|---|---|
| `id` | Generado por la base de datos |
| `correo` | Obligatorio, formato válido, único entre visibles |
| `nombre` | Obligatorio |
| `pais` | Obligatorio |
| `estatus` | `activo` o `no activo` |
| `eliminado_en` | `timestamptz` nullable; marca el borrado lógico y cuándo ocurrió |

Decisiones de integridad y seguridad:

- **Índice único parcial** sobre `correo` donde `eliminado_en IS NULL`: los correos no se repiten entre usuarios visibles sin impedir el histórico de ocultos.
- **RLS activado** con `GRANT` explícitos de `SELECT`, `INSERT` y `UPDATE` para el rol de la API. **Sin permiso de `DELETE`:** si la aplicación nunca debe borrar físicamente, la base de datos tampoco lo permite.
- **Regla de negocio documentada:** intentar crear un usuario con un correo que ya existe en un usuario oculto responde `409 Conflict` (no se restaura ni se duplica en silencio).
- Toda lectura normal excluye registros con `eliminado_en` cargado; eliminar equivale a actualizar esa columna.

## API

| Método y ruta | Acción | Respuestas |
|---|---|---|
| `GET /api/users` | Lista usuarios no eliminados | `200` |
| `POST /api/users` | Crea un usuario | `201`, `400`, `409` |
| `GET /api/users/:id` | Detalle de uno | `200`, `404` |
| `PATCH /api/users/:id` | Edita datos o estatus | `200`, `400`, `404`, `409` |
| `DELETE /api/users/:id` | Borrado lógico (soft delete) | `204`, `404` |

## Estructura del repositorio

```text
.
├── .agents/skills/            # Skills del agente: soft delete, funciones Vercel, tests y CI
├── .engram/                   # Memoria exportada del agente (Engram), revisada antes de publicar
├── .github/workflows/ci.yml   # CI/CD: job de tests y job de deploy condicional
├── api/
│   ├── users/
│   │   ├── index.ts           # GET listado y POST creación
│   │   └── [id].ts            # GET, PATCH y DELETE (soft delete)
│   └── simular-error.ts       # Error controlado de pruebas, desactivado en producción
├── lib/
│   ├── http/                  # Helpers de Request/Response y códigos HTTP
│   └── users/                 # service (reglas) y repository (datos), mockeables
├── public/                    # Vista web vanilla del CRUD
├── supabase/migrations/       # Esquema versionado: RLS, GRANTs, índice parcial
├── tests/                     # Tests unitarios y de endpoints (sin base de datos real)
├── AGENTS.md                  # Contrato de reglas del agente de código
├── PLAYBOOK.md                # Fases de trabajo con la IA y criterios de cierre
├── vercel.json                # git.deploymentEnabled: false (Vercel no despliega por push)
├── .env.example               # Nombres de variables de entorno (sin valores)
└── package.json               # Scripts: lint, test:unit, test:api
```

## Pruebas

Tres suites obligatorias antes de considerar terminada cualquier tarea:

| Suite | Comando | Qué cubre |
|---|---|---|
| Linter | `npm run lint` | Reglas de estilo y calidad sin errores |
| Unitarios | `npm run test:unit` | Validaciones, reglas de negocio, soft delete y filtro de correos de Sentry |
| Endpoints | `npm run test:api` | Cada ruta con su código correcto y sus errores, usando repositorio mockeado |

Los tests **nunca tocan la base de datos real ni la red**: el acceso a datos se inyecta, lo que mantiene la suite rápida, determinista y libre de secretos.

## CI/CD

Un único workflow (`.github/workflows/ci.yml`) con dos jobs:

- **`test`** (todo push y todo pull request): checkout, Node LTS, `npm ci`, lint, tests unitarios y de endpoints.
- **`deploy`**: `needs: test` y condicionado a `github.ref == 'refs/heads/main'` con evento `push`. Ejecuta `vercel pull`, `vercel build --prod` y `vercel deploy --prebuilt --prod`.

Garantías adicionales:

- **Secrets de CI:** `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`, solo como secrets de GitHub; nunca en el repositorio.
- **Ramas protegidas:** `main` y `develop` exigen pull request y el check de tests en verde antes de unir.
- **Vercel sin deploys automáticos:** `git.deploymentEnabled: false` en `vercel.json`; el único camino a producción es el pipeline con tests verdes.
- Si un test falla, el job de deploy no se ejecuta: **un test en rojo bloquea la release**.

## GitFlow y versionado

Todo cambio entra por pull request; nada se commitea directo en `main` o `develop`, y las ramas se conservan como historial del proceso.

| Tipo | Ejemplos en este proyecto | Destino |
|---|---|---|
| `feature/*` | `feature/datos-migracion`, `feature/crud-usuarios`, `feature/vista-crud`, `feature/sentry`, `feature/ci-workflow`, `feature/memoria-engram` | `develop` |
| `release/*` | `release/1.0.0` | `main` y `develop` |
| `hotfix/*` | `hotfix/1.0.1` | `main` y `develop` |

Versiones publicadas en `main`: **`v1.0.0`** (primera release) y **`v1.0.1`** (hotfix que desactiva en producción la ruta de error controlado usada para validar Sentry).

## Observabilidad y manejo de errores

**Sentry (aplicación):**

- SDK integrado en la vista (navegador) y en las funciones serverless.
- Solo se reportan fallos inesperados (`500`); las validaciones (`400`, `404`, `409`) no generan eventos.
- Privacidad por diseño: `sendDefaultPii` desactivado, `beforeSend` que filtra o reemplaza correos, sin cuerpos de petición ni datos personales; los tests no envían eventos.
- En serverless, `await Sentry.flush(2000)` antes de responder con error para no perder eventos.
- Cada evento etiquetado con `environment` y `release`, lo que permitió localizar y corregir un fallo real mediante un hotfix versionado.

**Langfuse (agente de IA):**

- Trazas de OpenRouter enviadas por Broadcast con **Privacy Mode**: se observan tokens, coste, latencia y modelo sin almacenar prompts ni respuestas.
- Sin correos ni datos personales en metadatos, usuario o sesión.

## Gobierno del desarrollo con IA

El código se construyó junto a un agente de código (OpenCode) operando bajo un contrato explícito y verificable:

- **Un solo modelo:** `deepseek/deepseek-v4.1-flash-1017` vía OpenRouter, con guardrail que impone **Zero Data Retention**, **correo en modo Redact** (llega al modelo como `[EMAIL]`) y presupuesto acotado.
- **Preset `oplesk-crud`:** ordenamiento por precio (floor), cuantización solo `fp8`, razonamiento en esfuerzo alto, tres proveedores con `fp8` y ZDR, `temperature/top_p` 1.0/1.0 y `top_k` 0.
- **Contrato de trabajo:** `AGENTS.md` (reglas innegociables), `PLAYBOOK.md` (fases con criterios de cierre) y tres skills técnicas (`supabase-soft-delete`, `vercel-functions`, `tests-y-ci`) adaptadas al proyecto.
- **Memoria persistente:** Engram con `mem_context` al abrir sesión, `mem_save` por decisión y `mem_session_summary` al cerrar; la memoria revisada y sin secretos se exporta al repositorio en `.engram/`.
- **Operación ubicua:** el agente corre dentro de Herdr, controlado desde escritorio y desde móvil por SSH.

## Seguridad y privacidad

- Claves y DSN únicamente como variables de entorno en Vercel y secrets de GitHub; `.env*` y `.vercel/` ignorados por git.
- La clave secreta de Supabase se usa **solo en el servidor**; el navegador jamás la ve.
- Datos de prueba exclusivamente ficticios; ningún correo real circula por código, tests, trazas o eventos.
- Permiso de `DELETE` inexistente en la base de datos para el rol de la API.
- Ruta de error controlado deshabilitada en producción desde el hotfix `v1.0.1`.

## Ejecución en local

Requisitos: Node.js LTS, Vercel CLI, Supabase CLI y cuentas propias de Vercel, Supabase, Sentry y OpenRouter.

```bash
git clone [URL del repo] && cd oplesk-crud
npm install

# Base de datos (proyecto Supabase propio)
supabase login
supabase link --project-ref TU_REF
supabase db push --remote

# Entorno y servidor local
vercel login
vercel link
vercel env pull .env.local   # o configura SUPABASE_URL, SUPABASE_SECRET_KEY y SENTRY_DSN
vercel dev                   # http://localhost:3000
```

Tests y calidad:

```bash
npm run lint
npm run test:unit
npm run test:api
```

> El proyecto queda listo para ejecutarse contra tus propios servicios: no incluye claves ni endpoints duros de terceros.

## Decisiones de diseño relevantes

- **Soft delete con `eliminado_en`** en lugar de borrado físico: auditoría sencilla, cero riesgo de pérdida y demostrable en la base de datos.
- **Arquitectura por capas con repositorio inyectable:** los endpoints se prueban sin infraestructura real.
- **Un workflow, dos jobs:** el CD depende explícitamente del CI (`needs: test`) y solo existe en `main`.
- **Migraciones aplicadas al remoto (`db push --remote`):** sin stack local con Docker, menos superficie de configuración y un solo origen de verdad.
- **`409` para correo de usuario oculto:** comportamiento explícito y testeado en lugar de restauraciones implícitas.

## Roadmap

- Autenticación y protección de la API.
- Vista de administración para restaurar usuarios ocultos.
- Paginación y ordenamiento del listado.

## Origen del proyecto

Construido como proyecto integral del hack **“CRUD con IA” de Oplesk**, con el objetivo de demostrar un flujo completo de producto: requisitos, gobierno de IA, datos, API, vista, errores, CI/CD, versionado y observabilidad.
