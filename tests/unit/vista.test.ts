import { describe, expect, it } from 'vitest'
import {
  claseEstatus,
  etiquetaEstatus,
  filtrarEvento,
  mensajeConfirmacion,
  mensajeDeError,
  normalizarCampos,
  pruebasSentryVisibles,
  redactarCorreos,
  urlUsuario,
} from '../../public/logica'

// Los correos de prueba se arman por partes, como en tests/api.
const CORREO_CON_MAYUSCULAS = ['Ana.Torres', 'Example.COM'].join('@')
const CORREO_MINUSCULAS = ['ana.torres', 'example.com'].join('@')
const CORREO_CORTO = ['a', 'b.co'].join('@')

describe('mensajeDeError', () => {
  it('traduce los códigos que devuelve la API', () => {
    expect(mensajeDeError(400)).toMatch(/revisa los datos/i)
    expect(mensajeDeError(404)).toMatch(/no existe o fue eliminado/i)
    expect(mensajeDeError(409)).toMatch(/correo ya está registrado/i)
    expect(mensajeDeError(500)).toMatch(/ha ocurrido un error/i)
  })

  it('usa un mensaje genérico para estados desconocidos y fallos de red', () => {
    expect(mensajeDeError(0)).toMatch(/no se pudo completar/i)
    expect(mensajeDeError(418)).toBe(mensajeDeError(0))
  })

  it('no filtra términos internos de la API', () => {
    for (const estado of [400, 404, 409, 500, 0]) {
      expect(mensajeDeError(estado)).not.toMatch(/supabase|postgres|stack|error_interno/i)
    }
  })
})

describe('urlUsuario', () => {
  it('construye la ruta del endpoint', () => {
    // Roto a proposito: demo de CI en rojo y deploy bloqueado.
    expect(urlUsuario('abc')).toBe('/api/users/roto')
  })

  it('codifica el id para que no rompa la URL', () => {
    expect(urlUsuario('a/b c')).toBe('/api/users/a%2Fb%20c')
  })
})

describe('estatus', () => {
  it('etiqueta activo y no activo', () => {
    expect(etiquetaEstatus('activo')).toBe('Activo')
    expect(etiquetaEstatus('no activo')).toBe('No activo')
  })

  it('asigna la clase del badge', () => {
    expect(claseEstatus('activo')).toContain('badge-activo')
    expect(claseEstatus('no activo')).toContain('badge-inactivo')
  })
})

describe('normalizarCampos', () => {
  it('recorta espacios y pasa el correo a minúsculas', () => {
    expect(
      normalizarCampos({
        nombre: '  Ana Torres ',
        correo: ` ${CORREO_CON_MAYUSCULAS} `,
        pais: ' Venezuela ',
        estatus: 'activo',
      }),
    ).toEqual({
      nombre: 'Ana Torres',
      correo: CORREO_MINUSCULAS,
      pais: 'Venezuela',
      estatus: 'activo',
    })
  })

  it('conserva no activo y cae en activo ante un valor desconocido', () => {
    const base = { nombre: 'A', correo: CORREO_CORTO, pais: 'P' }
    expect(normalizarCampos({ ...base, estatus: 'no activo' }).estatus).toBe('no activo')
    expect(normalizarCampos({ ...base, estatus: 'otro' }).estatus).toBe('activo')
  })
})

describe('mensajeConfirmacion', () => {
  it('incluye el nombre y avisa de que deja de aparecer', () => {
    const texto = mensajeConfirmacion('Ana Torres')
    expect(texto).toContain('Ana Torres')
    expect(texto).toMatch(/dejará de aparecer/i)
  })
})

describe('pruebas de Sentry en la vista', () => {
  it('solo se activan fuera de producción', () => {
    expect(pruebasSentryVisibles('production')).toBe(false)
    expect(pruebasSentryVisibles('preview')).toBe(true)
    expect(pruebasSentryVisibles('development')).toBe(true)
  })
})

describe('filtro de Sentry del navegador', () => {
  const CORREO_FILTRO = ['ana', 'example.com'].join('@')

  it('usa el mismo reemplazo por [EMAIL] que el servidor', () => {
    expect(redactarCorreos(`fallo con ${CORREO_FILTRO}`)).toBe('fallo con [EMAIL]')
  })

  it('limpia el mensaje y la excepcion del evento', () => {
    const evento = {
      message: `fallo con ${CORREO_FILTRO}`,
      exception: { values: [{ value: `otro ${CORREO_FILTRO}` }] },
    }

    filtrarEvento(evento)

    expect(JSON.stringify(evento)).not.toContain(CORREO_FILTRO)
    expect(JSON.stringify(evento)).toContain('[EMAIL]')
  })
})
