/**
 * Punto único de los errores 500.
 *
 * La fase 5 enchufa Sentry aquí, con `sendDefaultPii: false`, sin `event.user`,
 * sin `event.request.data` y con el correo redactado en `beforeSend`.
 *
 * Mientras no exista Sentry no se registra nada: el objeto de error podría contener
 * datos personales y las reglas del proyecto solo permiten logs con id y código de estado.
 */
export function reportInternalError(_error: unknown): void {}
