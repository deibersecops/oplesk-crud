---
name: vercel-functions
description: Usar al crear o modificar endpoints en la carpeta /api.
---
1. Un archivo por recurso; exporta un handler por método HTTP.
2. Valida la entrada y devuelve códigos HTTP correctos.
3. La lógica y el acceso a datos viven fuera de /api, para poder probarlos.
4. No devuelvas errores internos ni claves al cliente.
5. Captura los errores inesperados en Sentry y haz flush antes de responder.