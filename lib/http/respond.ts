import { ApiError, badRequest } from './errors'
import { reportInternalError } from './report'

export function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

export function emptyResponse(status = 204): Response {
  return new Response(null, { status })
}

/**
 * Traducción central de errores. Los `ApiError` salen con su código; cualquier otra cosa
 * es un 500 genérico y pasa por el punto único de Sentry, esperando el `flush`.
 */
export async function errorResponse(error: unknown): Promise<Response> {
  if (error instanceof ApiError) {
    return jsonResponse({ error: error.code }, error.status, error.headers)
  }

  await reportInternalError(error)
  return jsonResponse({ error: 'error_interno' }, 500)
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw badRequest()
  }
}
