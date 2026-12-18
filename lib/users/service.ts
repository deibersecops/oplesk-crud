import { badRequest, conflict, notFound } from '../http/errors'
import {
  ESTATUS,
  type Estatus,
  type NewUser,
  type User,
  type UserPatch,
  type UserRepository,
} from './types'

const PATRON_CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/
const PATRON_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const MAX_NOMBRE = 120
const MAX_PAIS = 80
const MAX_CORREO = 254

function cuerpoObjeto(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw badRequest()
  return body as Record<string, unknown>
}

function textoObligatorio(valor: unknown, maximo: number): string {
  if (typeof valor !== 'string') throw badRequest()
  const limpio = valor.trim()
  if (limpio.length === 0 || limpio.length > maximo) throw badRequest()
  return limpio
}

function correoValido(valor: unknown): string {
  if (typeof valor !== 'string') throw badRequest()
  const limpio = valor.trim().toLowerCase()
  if (limpio.length > MAX_CORREO || !PATRON_CORREO.test(limpio)) throw badRequest()
  return limpio
}

function estatusValido(valor: unknown): Estatus {
  if (typeof valor !== 'string' || !(ESTATUS as readonly string[]).includes(valor)) {
    throw badRequest()
  }
  return valor as Estatus
}

function idValido(valor: string): string {
  if (!PATRON_UUID.test(valor)) throw badRequest()
  return valor
}

export type UserService = {
  listar(): Promise<User[]>
  obtener(id: string): Promise<User>
  crear(body: unknown): Promise<User>
  actualizar(id: string, body: unknown): Promise<User>
  eliminar(id: string): Promise<void>
}

/**
 * Reglas de negocio. No conoce HTTP ni Supabase: recibe el repositorio por inyección
 * y traduce las violaciones a errores de aplicación.
 */
export function createUserService(repositorio: UserRepository): UserService {
  return {
    async listar() {
      return repositorio.listVisible()
    },

    async obtener(id) {
      const usuario = await repositorio.findVisibleById(idValido(id))
      if (!usuario) throw notFound()
      return usuario
    },

    async crear(body) {
      const datos = cuerpoObjeto(body)
      const nuevo: NewUser = {
        nombre: textoObligatorio(datos.nombre, MAX_NOMBRE),
        correo: correoValido(datos.correo),
        pais: textoObligatorio(datos.pais, MAX_PAIS),
        estatus: datos.estatus === undefined ? 'activo' : estatusValido(datos.estatus),
      }

      // La búsqueda NO filtra eliminado_en: un correo de un usuario oculto también es conflicto.
      const existente = await repositorio.findAnyByEmail(nuevo.correo)
      if (existente) throw conflict()

      return repositorio.insert(nuevo)
    },

    async actualizar(id, body) {
      const identificador = idValido(id)
      const actual = await repositorio.findVisibleById(identificador)
      if (!actual) throw notFound()

      const datos = cuerpoObjeto(body)
      const patch: UserPatch = {}
      if ('nombre' in datos) patch.nombre = textoObligatorio(datos.nombre, MAX_NOMBRE)
      if ('correo' in datos) patch.correo = correoValido(datos.correo)
      if ('pais' in datos) patch.pais = textoObligatorio(datos.pais, MAX_PAIS)
      if ('estatus' in datos) patch.estatus = estatusValido(datos.estatus)

      if (Object.keys(patch).length === 0) throw badRequest()

      if (patch.correo !== undefined) {
        const otro = await repositorio.findAnyByEmail(patch.correo)
        if (otro && otro.id !== identificador) throw conflict()
      }

      const actualizado = await repositorio.update(identificador, patch)
      if (!actualizado) throw notFound()
      return actualizado
    },

    async eliminar(id) {
      const eliminado = await repositorio.softDelete(idValido(id))
      if (!eliminado) throw notFound()
    },
  }
}
