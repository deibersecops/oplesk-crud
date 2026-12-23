import { captureException, flush, init } from '@sentry/node'
import type { NodeOptions } from '@sentry/node'
import pkg from '../../package.json'
import { filtrarEvento } from './redactar'

/**
 * Punto único de los errores 500.
 *
 * Solo se inicializa con DSN y fuera de los tests: en Vitest no se envía nada.
 * `dataCollection` (equivalente a `sendDefaultPii: false` desde v11) y `filtrarEvento`
 * impiden que un correo o cualquier dato personal llegue a Sentry.
 */
const dsn = process.env.SENTRY_DSN

/** En Vercel siempre existe `VERCEL_ENV`; en `vercel dev` se cae a NODE_ENV o development. */
export const entornoSentry =
  process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'development'

/**
 * Opciones sin DSN, exportadas para poder testear que la recolección de datos
 * personales sigue desactivada.
 */
export const opcionesSentry: NodeOptions = {
  environment: entornoSentry,
  release: pkg.version,
  // Sentry v11 sustituyó `sendDefaultPii` por `dataCollection`: sin usuario, sin
  // cookies, sin cabeceras, sin cuerpos de petición, sin query params y sin
  // variables locales en las trazas. `sendDefaultPii` ya no existe en `NodeOptions`,
  // así que no se declara: `dataCollection` es su equivalente y deja lo mismo en off.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
  },
  beforeSend(evento) {
    filtrarEvento(evento)
    return evento
  },
}

const activo = Boolean(dsn) && process.env.NODE_ENV !== 'test'

/** `false` en Vitest o sin DSN: los tests nunca inicializan Sentry. */
export const sentryActivo = activo

if (activo) {
  init({ ...opcionesSentry, dsn })

  // Sin datos de petición ni PII: solo confirma que el init quedó activo.
  console.log(`[sentry] activo environment=${entornoSentry} release=${pkg.version}`)
}

/**
 * Reporta el fallo y espera el envío antes de que la función responda.
 * Nunca lanza: un fallo de Sentry no debe romper la respuesta 500.
 */
export async function reportInternalError(error: unknown): Promise<void> {
  if (!activo) return

  try {
    captureException(error)
    await flush(2000)
  } catch {
    // Silencio deliberado: la respuesta al cliente ya está decidida.
  }
}
