import { createUsersHandler } from '../../lib/users/handlers'
import { createSupabaseUserRepository } from '../../lib/users/repository'
import { createUserService } from '../../lib/users/service'

// Handler fino: solo conecta el servicio real con el repositorio real.
const handler = createUsersHandler(createUserService(createSupabaseUserRepository()))

/**
 * El runtime Node de Vercel solo trata como handlers web los exports con nombre de
 * método HTTP; un `export default` se invoca como `(req, res)` y la respuesta web se
 * pierde. Se exportan todos los métodos para que el 405 conserve la cabecera `Allow`.
 */
export const GET = handler
export const POST = handler
export const PUT = handler
export const PATCH = handler
export const DELETE = handler
export const HEAD = handler
export const OPTIONS = handler
