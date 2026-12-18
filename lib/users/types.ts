export const ESTATUS = ['activo', 'no activo'] as const

export type Estatus = (typeof ESTATUS)[number]

export type User = {
  id: string
  nombre: string
  correo: string
  pais: string
  estatus: Estatus
  creado_en: string
  actualizado_en: string
  eliminado_en: string | null
}

export type NewUser = Pick<User, 'nombre' | 'correo' | 'pais' | 'estatus'>

export type UserPatch = Partial<Pick<User, 'nombre' | 'correo' | 'pais' | 'estatus'>>

/**
 * Contrato del acceso a datos. El servicio depende de esta interfaz, nunca de Supabase,
 * para que los tests puedan inyectar un doble sin tocar la base real ni la red.
 */
export interface UserRepository {
  listVisible(): Promise<User[]>
  findVisibleById(id: string): Promise<User | null>
  findAnyByEmail(correo: string): Promise<User | null>
  insert(input: NewUser): Promise<User>
  update(id: string, patch: UserPatch): Promise<User | null>
  softDelete(id: string): Promise<boolean>
}
