import { methodNotAllowed } from '../http/errors'
import { emptyResponse, errorResponse, jsonResponse, readJsonBody } from '../http/respond'
import type { UserService } from './service'

function idDesdeUrl(request: Request): string {
  const segmentos = new URL(request.url).pathname
    .split('/')
    .filter((segmento) => segmento.length > 0)
  return decodeURIComponent(segmentos[segmentos.length - 1] ?? '')
}

/**
 * Handlers finos: leen la petición, llaman al servicio y traducen a HTTP.
 * Toda la lógica vive en `lib/users/service.ts` y en el repositorio.
 */
export function createUsersHandler(service: UserService) {
  return async function usersHandler(request: Request): Promise<Response> {
    try {
      if (request.method === 'GET') {
        return jsonResponse(await service.listar())
      }
      if (request.method === 'POST') {
        const body = await readJsonBody(request)
        return jsonResponse(await service.crear(body), 201)
      }
      throw methodNotAllowed('GET, POST')
    } catch (error) {
      return errorResponse(error)
    }
  }
}

export function createUserHandler(service: UserService) {
  return async function userHandler(request: Request): Promise<Response> {
    try {
      const id = idDesdeUrl(request)

      switch (request.method) {
        case 'GET':
          return jsonResponse(await service.obtener(id))
        case 'PATCH':
          return jsonResponse(await service.actualizar(id, await readJsonBody(request)))
        case 'DELETE':
          await service.eliminar(id)
          return emptyResponse()
        default:
          throw methodNotAllowed('GET, PATCH, DELETE')
      }
    } catch (error) {
      return errorResponse(error)
    }
  }
}
