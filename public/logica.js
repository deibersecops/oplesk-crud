/**
 * Lógica pura de la vista: no toca el DOM ni la red.
 * Se testea con Vitest desde `tests/unit/vista.test.ts`.
 */

export const ESTATUS = ['activo', 'no activo']

const MENSAJES = {
  400: 'Revisa los datos: nombre, correo, país y estatus son obligatorios.',
  404: 'El usuario no existe o fue eliminado.',
  409: 'Ese correo ya está registrado.',
  500: 'Ha ocurrido un error. Inténtalo de nuevo.',
}

/** Mensaje visible para el usuario. Nunca incluye detalles internos de la API. */
export function mensajeDeError(estado) {
  return MENSAJES[estado] ?? 'No se pudo completar la operación. Inténtalo de nuevo.'
}

export function urlUsuario(id) {
  return `/api/users/${encodeURIComponent(id)}`
}

export function etiquetaEstatus(estatus) {
  return estatus === 'activo' ? 'Activo' : 'No activo'
}

export function claseEstatus(estatus) {
  return estatus === 'activo' ? 'badge badge-activo' : 'badge badge-inactivo'
}

/** Normaliza los campos del formulario igual que el servidor (trim y correo en minúsculas). */
export function normalizarCampos(campos) {
  return {
    nombre: campos.nombre.trim(),
    correo: campos.correo.trim().toLowerCase(),
    pais: campos.pais.trim(),
    estatus: campos.estatus === 'no activo' ? 'no activo' : 'activo',
  }
}

export function mensajeConfirmacion(nombre) {
  return `¿Eliminar a ${nombre}? Dejará de aparecer en el listado.`
}

/** La tarjeta de pruebas de Sentry solo se activa fuera de producción. */
export function pruebasSentryVisibles(entorno) {
  return entorno !== 'production'
}

const PATRON_CORREO = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/g

/** Mismo filtro que el servidor (`lib/http/redactar.ts`): correos a [EMAIL]. */
export function redactarCorreos(texto) {
  return texto.replace(PATRON_CORREO, '[EMAIL]')
}

function redactarValor(valor) {
  if (typeof valor === 'string') return redactarCorreos(valor)
  if (Array.isArray(valor)) return valor.map(redactarValor)
  if (valor !== null && typeof valor === 'object') return redactarDatos(valor)
  return valor
}

function redactarDatos(datos) {
  const salida = {}
  for (const [clave, valor] of Object.entries(datos)) salida[clave] = redactarValor(valor)
  return salida
}

/** Limpia el evento del navegador antes de enviarlo a Sentry. */
export function filtrarEvento(evento) {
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
