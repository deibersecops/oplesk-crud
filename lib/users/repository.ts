import type { NewUser, User, UserPatch, UserRepository } from './types'

const TABLA = 'users'
const COLUMNAS = 'id,nombre,correo,pais,estatus,creado_en,actualizado_en,eliminado_en'

type Configuracion = { url: string; clave: string }

/**
 * La clave secreta solo existe en el servidor y se lee de variables de entorno.
 * Nunca se registra ni se devuelve al cliente.
 */
function configuracion(): Configuracion {
  const url = process.env.SUPABASE_URL
  const clave = process.env.SUPABASE_SECRET_KEY
  if (!url || !clave) throw new Error('supabase_sin_configurar')
  return { url: url.replace(/\/+$/, ''), clave }
}

type OpcionesPeticion = {
  method: string
  headers?: Record<string, string>
  body?: string
}

async function peticion(ruta: string, opciones: OpcionesPeticion): Promise<Response> {
  const { url, clave } = configuracion()
  const response = await fetch(`${url}/rest/v1/${ruta}`, {
    method: opciones.method,
    body: opciones.body,
    headers: {
      apikey: clave,
      Authorization: `Bearer ${clave}`,
      'Content-Type': 'application/json',
      ...opciones.headers,
    },
  })

  if (!response.ok) {
    // No se propaga el cuerpo de PostgREST: puede contener datos de la fila.
    throw new Error(`supabase_error_${response.status}`)
  }

  return response
}

async function primerUsuario(response: Response): Promise<User | null> {
  const filas = (await response.json()) as User[]
  return filas[0] ?? null
}

/**
 * Repositorio real. Habla con PostgREST por fetch (sin dependencias nuevas) y aplica
 * el filtro `eliminado_en is null` en toda lectura de usuarios visibles.
 */
export function createSupabaseUserRepository(): UserRepository {
  return {
    async listVisible() {
      const response = await peticion(
        `${TABLA}?select=${COLUMNAS}&eliminado_en=is.null&order=creado_en.desc`,
        { method: 'GET' },
      )
      return (await response.json()) as User[]
    },

    async findVisibleById(id) {
      const response = await peticion(
        `${TABLA}?select=${COLUMNAS}&id=eq.${encodeURIComponent(id)}&eliminado_en=is.null&limit=1`,
        { method: 'GET' },
      )
      return primerUsuario(response)
    },

    async findAnyByEmail(correo) {
      const response = await peticion(
        `${TABLA}?select=${COLUMNAS}&correo=eq.${encodeURIComponent(correo)}&limit=1`,
        { method: 'GET' },
      )
      return primerUsuario(response)
    },

    async insert(input: NewUser) {
      const response = await peticion(TABLA, {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(input),
      })
      const creado = await primerUsuario(response)
      if (!creado) throw new Error('supabase_sin_respuesta')
      return creado
    },

    async update(id, patch: UserPatch) {
      const response = await peticion(
        `${TABLA}?id=eq.${encodeURIComponent(id)}&eliminado_en=is.null`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify(patch),
        },
      )
      return primerUsuario(response)
    },

    async softDelete(id) {
      const response = await peticion(
        `${TABLA}?id=eq.${encodeURIComponent(id)}&eliminado_en=is.null`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ eliminado_en: new Date().toISOString() }),
        },
      )
      return (await primerUsuario(response)) !== null
    },
  }
}
