import pkg from '../package.json'
import { entornoSentry } from '../lib/http/report'
import { jsonResponse } from '../lib/http/respond'

/**
 * Configuración pública de Sentry para el navegador.
 * El DSN de Sentry es público por diseño: no es el auth token ni la clave de Supabase.
 * Se lee de process.env para no escribir el valor en el repositorio.
 */
async function configuracion(): Promise<Response> {
  return jsonResponse(
    {
      dsn: process.env.SENTRY_DSN ?? null,
      environment: entornoSentry,
      release: pkg.version,
    },
    200,
    { 'cache-control': 'no-store' },
  )
}

export const GET = configuracion
