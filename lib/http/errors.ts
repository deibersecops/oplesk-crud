/**
 * Error de aplicación con su traducción HTTP. El servicio lanza estos errores y el handler
 * los convierte en `{ "error": "<codigo>" }` sin exponer detalles internos.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly headers: Record<string, string>

  constructor(status: number, code: string, headers: Record<string, string> = {}) {
    super(code)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.headers = headers
  }
}

export function badRequest(): ApiError {
  return new ApiError(400, 'solicitud_invalida')
}

export function notFound(): ApiError {
  return new ApiError(404, 'no_encontrado')
}

export function conflict(): ApiError {
  return new ApiError(409, 'conflicto')
}

export function methodNotAllowed(allow: string): ApiError {
  return new ApiError(405, 'metodo_no_permitido', { allow })
}
