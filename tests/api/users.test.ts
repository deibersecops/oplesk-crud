import { beforeEach, describe, expect, it } from 'vitest'
import { createUserHandler, createUsersHandler } from '../../lib/users/handlers'
import { createUserService } from '../../lib/users/service'
import {
  correo,
  crearUsuario,
  createFakeUserRepository,
  type FakeUserRepository,
} from './fake-repository'

const VISIBLE_ID = '11111111-1111-4111-8111-111111111111'
const OTRO_VISIBLE_ID = '22222222-2222-4222-8222-222222222222'
const OCULTO_ID = '33333333-3333-4333-8333-333333333333'
const INEXISTENTE_ID = '99999999-9999-4999-8999-999999999999'

type Handler = (request: Request) => Promise<Response>

let repo: FakeUserRepository
let coleccion: Handler
let elemento: Handler

beforeEach(() => {
  repo = createFakeUserRepository([
    crearUsuario({ id: VISIBLE_ID, nombre: 'Ana Torres', correo: correo('ana') }),
    crearUsuario({
      id: OTRO_VISIBLE_ID,
      nombre: 'Bruno Salas',
      correo: correo('bruno'),
      estatus: 'no activo',
    }),
    crearUsuario({
      id: OCULTO_ID,
      nombre: 'Carla Mendez',
      correo: correo('carla'),
      eliminado_en: '2026-12-10T00:00:00.000Z',
    }),
  ])

  const service = createUserService(repo)
  coleccion = createUsersHandler(service)
  elemento = createUserHandler(service)
})

function peticion(url: string, method: string, body?: unknown): Request {
  const init: RequestInit = { method }
  if (body !== undefined) {
    init.headers = { 'content-type': 'application/json' }
    init.body = typeof body === 'string' ? body : JSON.stringify(body)
  }
  return new Request(url, init)
}

function pedirColeccion(method = 'GET', body?: unknown): Promise<Response> {
  return coleccion(peticion('http://localhost/api/users', method, body))
}

function pedirElemento(id: string, method = 'GET', body?: unknown): Promise<Response> {
  return elemento(peticion(`http://localhost/api/users/${id}`, method, body))
}

describe('GET /api/users', () => {
  it('devuelve 200 y solo los usuarios con eliminado_en nulo', async () => {
    const response = await pedirColeccion()
    const body = (await response.json()) as Array<{ id: string }>

    expect(response.status).toBe(200)
    expect(body.map((usuario) => usuario.id)).toEqual([VISIBLE_ID, OTRO_VISIBLE_ID])
    expect(body.some((usuario) => usuario.id === OCULTO_ID)).toBe(false)
  })

  it('responde 405 con Allow si el método no está soportado', async () => {
    const response = await pedirColeccion('PUT')

    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('GET, POST')
    expect(await response.json()).toEqual({ error: 'metodo_no_permitido' })
  })
})

describe('POST /api/users', () => {
  it('responde 201 con datos válidos y estatus activo por defecto', async () => {
    const response = await pedirColeccion('POST', {
      nombre: 'Diego Rivas',
      correo: correo('diego').toUpperCase(),
      pais: 'Perú',
    })
    const body = (await response.json()) as { id: string; correo: string; estatus: string }

    expect(response.status).toBe(201)
    expect(body.correo).toBe(correo('diego'))
    expect(body.estatus).toBe('activo')
    expect(repo.rows).toHaveLength(4)
  })

  it('responde 400 con correo inválido', async () => {
    const response = await pedirColeccion('POST', {
      nombre: 'Diego Rivas',
      correo: 'sin-arroba',
      pais: 'Perú',
    })

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'solicitud_invalida' })
  })

  it('responde 400 si falta nombre o país', async () => {
    const sinNombre = await pedirColeccion('POST', {
      correo: correo('diego'),
      pais: 'Perú',
    })
    const sinPais = await pedirColeccion('POST', {
      nombre: 'Diego Rivas',
      correo: correo('diego'),
    })

    expect(sinNombre.status).toBe(400)
    expect(sinPais.status).toBe(400)
  })

  it('responde 400 con estatus fuera de los dos valores permitidos', async () => {
    const response = await pedirColeccion('POST', {
      nombre: 'Diego Rivas',
      correo: correo('diego'),
      pais: 'Perú',
      estatus: 'inactivo',
    })

    expect(response.status).toBe(400)
  })

  it('responde 400 si el cuerpo no es JSON válido', async () => {
    const response = await pedirColeccion('POST', '{"nombre":')

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'solicitud_invalida' })
  })

  it('responde 409 si el correo ya existe entre los visibles', async () => {
    const response = await pedirColeccion('POST', {
      nombre: 'Otra Persona',
      correo: correo('ana'),
      pais: 'Chile',
    })

    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: 'conflicto' })
  })

  it('responde 409 si el correo existe en un usuario oculto', async () => {
    const response = await pedirColeccion('POST', {
      nombre: 'Otra Persona',
      correo: correo('carla'),
      pais: 'Chile',
    })

    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: 'conflicto' })
  })
})

describe('GET /api/users/:id', () => {
  it('responde 200 con un usuario visible', async () => {
    const response = await pedirElemento(VISIBLE_ID)
    const body = (await response.json()) as { id: string; nombre: string }

    expect(response.status).toBe(200)
    expect(body.id).toBe(VISIBLE_ID)
    expect(body.nombre).toBe('Ana Torres')
  })

  it('responde 404 si no existe', async () => {
    const response = await pedirElemento(INEXISTENTE_ID)

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'no_encontrado' })
  })

  it('responde 404 si está eliminado', async () => {
    const response = await pedirElemento(OCULTO_ID)

    expect(response.status).toBe(404)
  })

  it('responde 400 si el id de la URL no es un UUID', async () => {
    const response = await pedirElemento('no-es-un-uuid')

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'solicitud_invalida' })
  })

  it('responde 405 con Allow si el método no está soportado', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'POST')

    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('GET, PATCH, DELETE')
  })
})

describe('PATCH /api/users/:id', () => {
  it('responde 200 y actualiza solo los campos enviados', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'PATCH', { nombre: 'Ana Actualizada' })
    const body = (await response.json()) as { nombre: string; pais: string }

    expect(response.status).toBe(200)
    expect(body.nombre).toBe('Ana Actualizada')
    expect(body.pais).toBe('Venezuela')
  })

  it('responde 400 por estatus inválido', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'PATCH', { estatus: 'inactivo' })

    expect(response.status).toBe(400)
  })

  it('responde 400 por correo inválido', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'PATCH', { correo: 'sin-arroba' })

    expect(response.status).toBe(400)
  })

  it('responde 400 si no se envía ningún campo editable', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'PATCH', {})

    expect(response.status).toBe(400)
  })

  it('responde 404 si no existe', async () => {
    const response = await pedirElemento(INEXISTENTE_ID, 'PATCH', { nombre: 'Nadie' })

    expect(response.status).toBe(404)
  })

  it('responde 404 si está eliminado', async () => {
    const response = await pedirElemento(OCULTO_ID, 'PATCH', { nombre: 'Nadie' })

    expect(response.status).toBe(404)
  })

  it('responde 409 si intenta usar el correo de otro usuario visible', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'PATCH', { correo: correo('bruno') })

    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: 'conflicto' })
  })

  it('responde 409 si intenta usar el correo de un usuario oculto', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'PATCH', { correo: correo('carla') })

    expect(response.status).toBe(409)
  })

  it('permite guardar el mismo correo que ya tiene el usuario', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'PATCH', { correo: correo('ana') })

    expect(response.status).toBe(200)
  })

  it('responde 404 si la fila desaparece entre la lectura y la escritura', async () => {
    repo.update = async () => null

    const response = await pedirElemento(VISIBLE_ID, 'PATCH', { nombre: 'Ana Tarde' })

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'no_encontrado' })
  })
})

describe('DELETE /api/users/:id', () => {
  it('responde 204 y marca eliminado_en sin borrar la fila', async () => {
    const response = await pedirElemento(VISIBLE_ID, 'DELETE')

    expect(response.status).toBe(204)
    expect(await response.text()).toBe('')
    expect(repo.rows).toHaveLength(3)

    const fila = repo.rows.find((usuario) => usuario.id === VISIBLE_ID)
    expect(fila?.eliminado_en).not.toBeNull()
  })

  it('responde 404 si no existe', async () => {
    const response = await pedirElemento(INEXISTENTE_ID, 'DELETE')

    expect(response.status).toBe(404)
  })

  it('responde 404 si ya estaba eliminado', async () => {
    const response = await pedirElemento(OCULTO_ID, 'DELETE')

    expect(response.status).toBe(404)
  })

  it('deja de aparecer en el listado tras el soft delete', async () => {
    await pedirElemento(VISIBLE_ID, 'DELETE')
    const response = await pedirColeccion()
    const body = (await response.json()) as Array<{ id: string }>

    expect(body.map((usuario) => usuario.id)).toEqual([OTRO_VISIBLE_ID])
  })
})

describe('errores internos', () => {
  it('responde 500 sin filtrar detalles internos', async () => {
    repo.findVisibleById = async () => {
      throw new Error('fallo interno con detalle sensible')
    }

    const response = await pedirElemento(VISIBLE_ID)
    const texto = await response.text()

    expect(response.status).toBe(500)
    expect(JSON.parse(texto)).toEqual({ error: 'error_interno' })
    expect(texto).not.toContain('detalle sensible')
  })

  it('responde 500 en el listado sin filtrar detalles internos', async () => {
    repo.listVisible = async () => {
      throw new Error('fallo interno con detalle sensible')
    }

    const response = await pedirColeccion()
    const texto = await response.text()

    expect(response.status).toBe(500)
    expect(JSON.parse(texto)).toEqual({ error: 'error_interno' })
    expect(texto).not.toContain('detalle sensible')
  })
})
