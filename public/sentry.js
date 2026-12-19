import { filtrarEvento } from './logica.js'

/**
 * Integración de Sentry en el navegador con el Loader oficial (única excepción externa).
 * La configuración pública se pide a /api/sentry-config: el DSN nunca vive en el repo.
 */
async function cargarSentry() {
  try {
    const respuesta = await fetch('/api/sentry-config', { cache: 'no-store' })
    if (!respuesta.ok) return

    const config = await respuesta.json()
    if (!config.dsn) return

    const clavePublica = new URL(config.dsn).username
    if (!clavePublica) return

    window.sentryOnLoad = () => {
      window.Sentry.init({
        dsn: config.dsn,
        environment: config.environment ?? undefined,
        release: config.release,
        // El Loader sirve la última versión del SDK: `dataCollection` es el equivalente
        // a `sendDefaultPii: false` desde v11. Se deja también `sendDefaultPii` por si
        // el Loader sirviera una v10, donde `dataCollection` aún no existe.
        sendDefaultPii: false,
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
      })
    }

    const script = document.createElement('script')
    script.src = `https://js.sentry-cdn.com/${encodeURIComponent(clavePublica)}.min.js`
    script.crossOrigin = 'anonymous'
    script.onerror = () => {
      // Sin loader la vista sigue funcionando; solo se pierde el reporte.
      delete window.sentryOnLoad
    }
    document.head.append(script)
  } catch {
    // Sin Sentry configurado la vista no se rompe.
  }
}

void cargarSentry()
