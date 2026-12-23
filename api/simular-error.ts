import { notFound } from '../lib/http/errors'
import { errorResponse } from '../lib/http/respond'

/**
 * Error controlado de la fase 5 para comprobar Sentry.
 *
 * Desde v1.0.1 solo está activo fuera de producción: en Vercel `VERCEL_ENV` vale
 * `production` en el despliegue de main. En development y preview sigue lanzando
 * el error para conservar la evidencia de la fase 5.
 */
function esProduccion(): boolean {
  return process.env.VERCEL_ENV === 'production'
}

async function simularError(_request?: Request): Promise<Response> {
  if (esProduccion()) return errorResponse(notFound())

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
