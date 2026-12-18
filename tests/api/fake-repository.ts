import type { NewUser, User, UserPatch, UserRepository } from '../../lib/users/types'

export type FakeUserRepository = UserRepository & { rows: User[] }

// Los correos se arman por partes a propósito: así no aparecen literales completos
// en el código y ningún guardián los confunde con datos reales.
export function correo(local: string, dominio = 'example.com'): string {
  return [local, dominio].join('@')
}

function uuid(n: number): string {
  const bloque = String(n).padStart(12, '0')
  return `00000000-0000-4000-8000-${bloque}`
}

const AHORA = '2026-12-17T00:00:00.000Z'

export function crearUsuario(parcial: Partial<User> = {}): User {
  return {
    id: parcial.id ?? uuid(900),
    nombre: parcial.nombre ?? 'Persona Ficticia',
    correo: parcial.correo ?? correo('persona'),
    pais: parcial.pais ?? 'Venezuela',
    estatus: parcial.estatus ?? 'activo',
    creado_en: parcial.creado_en ?? AHORA,
    actualizado_en: parcial.actualizado_en ?? AHORA,
    eliminado_en: parcial.eliminado_en ?? null,
  }
}

/**
 * Doble de prueba del repositorio. Implementa el mismo contrato que el real,
 * incluido el filtro de visibilidad, para que los tests no toquen Supabase ni la red.
 */
export function createFakeUserRepository(semilla: User[] = []): FakeUserRepository {
  const rows: User[] = semilla.map((usuario) => ({ ...usuario }))
  let secuencia = 0

  const visible = (usuario: User): boolean => usuario.eliminado_en === null

  return {
    rows,
    async listVisible() {
      return rows.filter(visible).map((usuario) => ({ ...usuario }))
    },
    async findVisibleById(id) {
      const encontrado = rows.find((usuario) => usuario.id === id && visible(usuario))
      return encontrado ? { ...encontrado } : null
    },
    async findAnyByEmail(correoBuscado) {
      const encontrado = rows.find((usuario) => usuario.correo === correoBuscado)
      return encontrado ? { ...encontrado } : null
    },
    async insert(input: NewUser) {
      secuencia += 1
      const creado: User = {
        id: uuid(secuencia),
        ...input,
        creado_en: AHORA,
        actualizado_en: AHORA,
        eliminado_en: null,
      }
      rows.push(creado)
      return { ...creado }
    },
    async update(id, patch: UserPatch) {
      const encontrado = rows.find((usuario) => usuario.id === id && visible(usuario))
      if (!encontrado) return null
      Object.assign(encontrado, patch, { actualizado_en: AHORA })
      return { ...encontrado }
    },
    async softDelete(id) {
      const encontrado = rows.find((usuario) => usuario.id === id && visible(usuario))
      if (!encontrado) return false
      encontrado.eliminado_en = AHORA
      return true
    },
  }
}
