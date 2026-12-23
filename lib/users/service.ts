import { z } from 'zod'
import { badRequest, conflict, notFound } from '../http/errors'
import { ESTATUS, type NewUser, type User, type UserPatch, type UserRepository } from './types'

const MAX_NOMBRE = 120
const MAX_PAIS = 80
const MAX_CORREO = 254

const PATRON_CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/
const PATRON_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * Validación en servidor con zod (AGENTS.md): la forma y el formato se comprueban aquí,
 * antes de tocar el repositorio. El cliente no es de fiar y ningún dato llega sin validar.
 */
const esquemaNombre = z.string().trim().min(1).max(MAX_NOMBRE)
const esquemaPais = z.string().trim().min(1).max(MAX_PAIS)
const esquemaCorreo = z
  .string()
  .trim()
  .max(MAX_CORREO)
  .regex(PATRON_CORREO)
  // `correo` se guarda normalizado; el índice único parcial es sensible a mayúsculas.
  .transform((valor) => valor.toLowerCase())
const esquemaEstatus = z.enum(ESTATUS)
const esquemaId = z.string().regex(PATRON_UUID)

const esquemaCreacion = z.object({
  nombre: esquemaNombre,
  correo: esquemaCorreo,
  pais: esquemaPais,
  estatus: esquemaEstatus.optional(),
})

const esquemaActualizacion = z.object({
  nombre: esquemaNombre.optional(),
  correo: esquemaCorreo.optional(),
  pais: esquemaPais.optional(),
  estatus: esquemaEstatus.optional(),
})

/**
 * Traduce cualquier fallo de zod al 400 de la API: al cliente nunca le llegan los
 * detalles del esquema ni los valores recibidos.
 */
function validar<T>(esquema: z.ZodType<T>, valor: unknown): T {
  const resultado = esquema.safeParse(valor)
  if (!resultado.success) throw badRequest()
  return resultado.data
}

function idValido(valor: string): string {
  return validar(esquemaId, valor)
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
      const datos = validar(esquemaCreacion, body)
      const nuevo: NewUser = {
        nombre: datos.nombre,
        correo: datos.correo,
        pais: datos.pais,
        estatus: datos.estatus ?? 'activo',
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

      const datos = validar(esquemaActualizacion, body)
      const patch: UserPatch = {}
      if (datos.nombre !== undefined) patch.nombre = datos.nombre
      if (datos.correo !== undefined) patch.correo = datos.correo
      if (datos.pais !== undefined) patch.pais = datos.pais
      if (datos.estatus !== undefined) patch.estatus = datos.estatus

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
