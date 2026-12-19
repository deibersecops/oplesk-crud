/**
 * Filtro de datos personales para Sentry. Función pura y testeable.
 *
 * `sendDefaultPii: false` ya evita adjuntar usuario y cuerpo de la petición;
 * esto cubre además cualquier correo que llegue dentro de un mensaje de error.
 */

const PATRON_CORREO = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/g

const REEMPLAZO = '[EMAIL]'

export type EventoFiltrable = {
  message?: string
  exception?: { values?: Array<{ value?: string }> }
  breadcrumbs?: Array<{ message?: string; data?: Record<string, unknown> }>
  extra?: Record<string, unknown>
}

export function redactarCorreos(texto: string): string {
  return texto.replace(PATRON_CORREO, REEMPLAZO)
}

function redactarValor(valor: unknown): unknown {
  if (typeof valor === 'string') return redactarCorreos(valor)
  if (Array.isArray(valor)) return valor.map(redactarValor)
  if (valor !== null && typeof valor === 'object') {
    return redactarDatos(valor as Record<string, unknown>)
  }
  return valor
}

function redactarDatos(datos: Record<string, unknown>): Record<string, unknown> {
  const salida: Record<string, unknown> = {}
  for (const [clave, valor] of Object.entries(datos)) {
    salida[clave] = redactarValor(valor)
  }
  return salida
}

/** Reemplaza correos en el evento antes de enviarlo a Sentry. */
export function filtrarEvento(evento: EventoFiltrable): void {
  if (evento.message) evento.message = redactarCorreos(evento.message)

  for (const excepcion of evento.exception?.values ?? []) {
    if (excepcion.value) excepcion.value = redactarCorreos(excepcion.value)
  }

  for (const breadcrumb of evento.breadcrumbs ?? []) {
    if (breadcrumb.message) breadcrumb.message = redactarCorreos(breadcrumb.message)
    if (breadcrumb.data) breadcrumb.data = redactarDatos(breadcrumb.data)
  }

  if (evento.extra) evento.extra = redactarDatos(evento.extra)
}
