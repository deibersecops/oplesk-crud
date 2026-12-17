# Proyecto: CRUD de usuarios (Oplesk)
## Stack
Vercel Functions (/api, TypeScript), Supabase (Postgres), Vitest, ESLint, GitHub Actions.
## Comandos
npm run lint | npm run test:unit | npm run test:api | vercel dev
## Reglas
- Eliminar es soft delete. Nunca uses DELETE ni .delete() sobre usuarios.
- La clave secreta de Supabase solo se usa en el servidor, desde variables de entorno.
- No leas ni imprimas archivos .env.
- Datos ficticios. Si ves [EMAIL], no lo copies al código: es un dato redactado.
- Todo cambio de esquema va en una migración nueva.
- Al abrir la sesión, llama a mem_context en Engram antes de tocar el código.
- Guarda cada decisión con mem_save.
- Antes de cerrar la sesión, llama a mem_session_summary.
- Los errores 500 se reportan a Sentry, sin correos ni cuerpos de la petición.
- GitFlow: trabaja en feature/* desde develop. Nunca hagas commit directo en main o develop.
- Antes de dar una tarea por terminada, ejecuta lint y tests y muestra el resultado.
- No desactives ni borres tests para que pase el CI. Pregunta antes de añadir dependencias.