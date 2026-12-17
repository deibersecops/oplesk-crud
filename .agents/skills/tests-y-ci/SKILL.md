---
name: tests-y-ci
description: Usar antes de terminar una tarea o al tocar el workflow de GitHub.
---
1. Ejecuta lint, tests de código y tests de endpoints.
2. Cubre el caso correcto y el error de cada endpoint.
3. Los tests no usan la base de datos real.
4. El deploy depende del job de tests (needs: test) y solo sale de main.
5. Sigue GitFlow: el pull request va a develop, salvo release y hotfix.