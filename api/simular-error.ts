import { errorResponse } from '../lib/http/respond'

/**
 * Error controlado de la fase 5: pasa por el manejador central para reportarse a Sentry
 * y responder 500. NO se corrige aquí: la corrección va en el hotfix v1.0.1.
 */
async function simularError(): Promise<Response> {
  try {
    throw new Error('error_simulado_fase_5')
  } catch (error) {
    return errorResponse(error)
  }
}

export const GET = simularError
export const POST = simularError
export const PUT = simularError
export const PATCH = simularError
export const DELETE = simularError
export const HEAD = simularError
export const OPTIONS = simularError
