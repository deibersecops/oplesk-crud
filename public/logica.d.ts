/** Tipos de `public/logica.js` para que los tests en TypeScript lo importen sin `allowJs`. */

export type Estatus = 'activo' | 'no activo'

export declare const ESTATUS: readonly Estatus[]

export declare function mensajeDeError(estado: number): string

export declare function urlUsuario(id: string): string

export declare function etiquetaEstatus(estatus: Estatus): string

export declare function claseEstatus(estatus: Estatus): string

export declare function normalizarCampos(campos: {
  nombre: string
  correo: string
  pais: string
  estatus: string
}): { nombre: string; correo: string; pais: string; estatus: Estatus }

export declare function mensajeConfirmacion(nombre: string): string

export declare function pruebasSentryVisibles(entorno: string): boolean

export declare function redactarCorreos(texto: string): string

export declare function filtrarEvento(evento: {
  message?: string
  exception?: { values?: Array<{ value?: string }> }
  breadcrumbs?: Array<{ message?: string; data?: Record<string, unknown> }>
  extra?: Record<string, unknown>
}): void
