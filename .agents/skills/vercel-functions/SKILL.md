---
name: vercel-functions
description: Usar al crear o modificar endpoints en la carpeta /api.
---

# Endpoints en /api

## Estructura

1. Un archivo por recurso (`api/users/index.ts`, `api/users/[id].ts`), con dispatch por método HTTP.
2. Runtime **Node**, no Edge: la clave secreta de Supabase y el `flush` de Sentry lo requieren.
3. El handler se construye con un repositorio inyectado (fábrica), para testearlo con un fake.
4. La lógica y el acceso a datos viven en `lib/`. En `/api` solo validación de forma y traducción a HTTP.

## Firma del handler (runtime Node)

Verificado con `vercel dev` (CLI 69.5.0, `@vercel/node` 42):

- Exporta una función por método HTTP (`export const GET = handler`). Solo esos exports se tratan como handlers web `Request -> Response`.
- Un `export default` se invoca como `(req, res)`: la `Response` devuelta se descarta y la petición se queda colgada hasta el timeout.
- Exporta también `PUT`, `PATCH`, `DELETE`, `HEAD` y `OPTIONS` apuntando al mismo dispatcher para que el 405 conserve la cabecera `Allow`.
- El cuerpo llega crudo dentro del `Request`: el JSON inválido se detecta en el handler y devuelve 400.

## Orden obligatorio

método → validación (zod) → servicio → respuesta. Nunca se toca la base de datos antes de validar.

## Códigos

| Código | Cuándo |
| :--- | :--- |
| 200 | lectura o actualización correcta |
| 201 | alta correcta |
| 204 | soft delete correcto, sin cuerpo |
| 400 | validación fallida |
| 404 | no existe o está eliminado (mismo código, no se distingue) |
| 405 | método no soportado, con cabecera `Allow` |
| 409 | correo duplicado entre activos |
| 500 | error inesperado, respuesta genérica |

## Errores

- Al cliente: `{ "error": "<codigo>" }`, sin mensaje de Postgres, sin stack, sin detalles internos.
- 500: `captureException` con `requestId` y ruta, `await Sentry.flush(2000)` y respuesta genérica.
- Logs: solo `id` y código de estado; nunca correo ni cuerpo de la petición.

## Anti-ejemplos

- Importar `@supabase/supabase-js` en el frontend o exponer claves en el bundle.
- Devolver `error.message` o el error de Postgres al cliente.
- `console.log(body)` o registrar el correo.
- Poner reglas de negocio o SQL dentro de `/api`.
