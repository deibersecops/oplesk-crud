import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '../../api/simular-error'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('api/simular-error', () => {
  it('responde 404 en production', async () => {
    vi.stubEnv('VERCEL_ENV', 'production')

    const respuesta = await GET(new Request('https://ejemplo.test/api/simular-error'))

    expect(respuesta.status).toBe(404)
    expect(await respuesta.json()).toEqual({ error: 'no_encontrado' })
  })

  it('sigue lanzando el error controlado en preview', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview')

    const respuesta = await POST(
      new Request('https://ejemplo.test/api/simular-error', { method: 'POST' }),
    )

    expect(respuesta.status).toBe(500)
    expect(await respuesta.json()).toEqual({ error: 'error_interno' })
  })

  it('sigue activo en development', async () => {
    vi.stubEnv('VERCEL_ENV', 'development')

    const respuesta = await GET(new Request('https://ejemplo.test/api/simular-error'))

    expect(respuesta.status).toBe(500)
  })
})
