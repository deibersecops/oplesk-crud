---
name: tests-y-ci
description: Usar antes de terminar una tarea o al tocar el workflow de GitHub.
---

# Tests y CI

## Dos suites

| Suite | Ruta | Qué prueba |
| :--- | :--- | :--- |
| unit | `tests/unit` | validación, reglas de negocio, repositorio contra un fake |
| api | `tests/api` | el handler con repositorio falso y Sentry mockeado |

Ninguna toca la base de datos real ni hace red. Nada de `--passWithNoTests` ni `.skip` para llegar a verde.

## Casos mínimos por endpoint

- Lista: no incluye usuarios con `eliminado_en`.
- Detalle de un usuario eliminado: 404.
- Alta con correo duplicado entre activos: 409.
- Body inválido: 400.
- Método no soportado: 405.
- Error inesperado: 500 genérico, sin detalles internos.

## Tests guardianes

- Falla si aparece `.delete()` o `DELETE FROM usuarios` en `api/` o `lib/`.
- Falla si la respuesta del 500 contiene la clave secreta o un correo en claro.

## CI

1. Ejecuta `lint`, `test:unit` y `test:api`.
2. Job `test` en Node 20/22; job `deploy` con `needs: [test]`.
3. Deploy solo con `push` a `refs/heads/main`; `permissions: contents: read` y `concurrency`.
4. Secretos solo por GitHub Secrets, nunca en el workflow ni en logs.
5. Sigue GitFlow: el pull request va a `develop`, salvo `release/*` y `hotfix/*`.
