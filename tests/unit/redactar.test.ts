import { describe, expect, it } from 'vitest'
import { filtrarEvento, redactarCorreos } from '../../lib/http/redactar'
import { opcionesSentry, sentryActivo } from '../../lib/http/report'

// Los correos de prueba se arman por partes, como en el resto de tests.
const CORREO = ['ana.torres', 'example.com'].join('@')
const OTRO_CORREO = ['soporte', 'example.org'].join('@')

describe('redactarCorreos', () => {
  it('reemplaza el correo por [EMAIL]', () => {
    expect(redactarCorreos(`fallo al crear ${CORREO}`)).toBe('fallo al crear [EMAIL]')
  })

  it('reemplaza varios correos en el mismo texto', () => {
    const texto = redactarCorreos(`${CORREO} y ${OTRO_CORREO}`)
    expect(texto).toBe('[EMAIL] y [EMAIL]')
    expect(texto).not.toContain('@')
  })

  it('no toca textos sin correo', () => {
    expect(redactarCorreos('error_interno 500')).toBe('error_interno 500')
  })

  it('es idempotente con [EMAIL]', () => {
    expect(redactarCorreos('[EMAIL]')).toBe('[EMAIL]')
  })
})

describe('filtrarEvento', () => {
  it('deja el evento sin correos en mensaje, excepcion, breadcrumbs y extra', () => {
    const evento = {
      message: `alta fallida para ${CORREO}`,
      exception: { values: [{ value: `correo duplicado ${OTRO_CORREO}` }] },
      breadcrumbs: [{ message: `envio a ${CORREO}`, data: { contacto: CORREO } }],
      extra: { detalle: { correo: OTRO_CORREO, anidado: [CORREO] } },
    }

    filtrarEvento(evento)

    const serializado = JSON.stringify(evento)
    expect(serializado).not.toContain(CORREO)
    expect(serializado).not.toContain(OTRO_CORREO)
    expect(serializado).toContain('[EMAIL]')
  })

  it('conserva los eventos sin correo', () => {
    const evento = { message: 'error_interno' }
    filtrarEvento(evento)
    expect(evento.message).toBe('error_interno')
  })
})

describe('opciones de Sentry del servidor', () => {
  it('no se inicializa en tests', () => {
    expect(sentryActivo).toBe(false)
  })

  it('desactiva toda recoleccion de datos personales', () => {
    expect(opcionesSentry.dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    })
  })

  it('beforeSend deja el mensaje sin el correo', () => {
    const evento = { message: `fallo al crear ${CORREO}` }

    opcionesSentry.beforeSend?.(evento as never, {} as never)

    expect(evento.message).not.toContain(CORREO)
    expect(evento.message).toBe('fallo al crear [EMAIL]')
  })
})
