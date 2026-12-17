# PLAYBOOK.md — Flujo de trabajo y ejecución

Sigue este playbook fase por fase. No avances a la siguiente fase ni apliques cambios destructivos o de despliegue sin cumplir el criterio de cierre de la fase actual.

## Fases del flujo

| Fase | Prompt / Acción base | Criterio de terminada |
| :--- | :--- | :--- |
| **0. Gobierno** | `"Responde con una frase de prueba."` | La traza aparece en Langfuse |
| **Al abrir sesión** | `"Consulta Engram y resume dónde nos quedamos."` | Recupera la sesión anterior |
| **Al cerrar sesión** | `"Guarda en Engram el resumen de la sesión."` | Se ve en `engram tui` |
| **1. Plan** | `"Lee AGENTS.md y propón el plan, la estructura y las ramas feature. No escribas código todavía."` | Entiendes y apruebas el plan |
| **2. Datos** | `"Crea la migración de usuarios con soft delete, RLS y permisos mínimos."` | `db push` sin errores |
| **3. API** | `"Escribe primero los tests de los endpoints y luego las funciones."` | Tests en verde en local |
| **4. Vista** | `"Crea una vista simple para el CRUD que consuma /api."` | CRUD probado en `vercel dev` |
| **5. Errores** | `"Integra Sentry en la web y en /api sin enviar datos personales."` | El error de prueba aparece |
| **6. CI/CD** | `"Crea el workflow: tests y, solo si pasan, deploy."` | Deploy desde `main` en verde |
| **7. Revisión** | `"Busca secretos expuestos, borrados físicos y casos sin test."` | Hallazgos corregidos |