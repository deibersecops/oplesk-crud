import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from '../../api/sentry-config'

// DSN ficticio: no es un DSN real ni apunta a ningún proyecto de Sentry.
const DSN_FICTICIO = `https://${'x'.repeat(32)}@ejemplo.test/1`

type ConfigPublica = { dsn: string | null; environment: string; release: string }

async function configurar(): Promise<{ respuesta: Response; cuerpo: ConfigPublica }> {
  const respuesta = await GET()
  return { respuesta, cuerpo: (await respuesta.json()) as ConfigPublica }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('GET /api/sentry-config', () => {
  it('devuelve dsn null si no hay SENTRY_DSN configurado', async () => {
    vi.stubEnv('SENTRY_DSN', undefined)

    const { respuesta, cuerpo } = await configurar()

    expect(respuesta.status).toBe(200)
    expect(cuerpo.dsn).toBeNull()
  })

  it('expone el DSN público y la versión cuando hay SENTRY_DSN', async () => {
    vi.stubEnv('SENTRY_DSN', DSN_FICTICIO)

    const { cuerpo } = await configurar()

    expect(cuerpo.dsn).toBe(DSN_FICTICIO)
    expect(cuerpo.release).toMatch(/^\d+\.\d+\.\d+/)
    expect(typeof cuerpo.environment).toBe('string')
    expect(cuerpo.environment.length).toBeGreaterThan(0)
  })

  it('no cachea la respuesta y responde JSON', async () => {
    vi.stubEnv('SENTRY_DSN', DSN_FICTICIO)

    const { respuesta } = await configurar()

    expect(respuesta.headers.get('cache-control')).toBe('no-store')
    expect(respuesta.headers.get('content-type')).toContain('application/json')
  })
})
