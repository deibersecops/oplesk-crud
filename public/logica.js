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
