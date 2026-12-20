import {
  claseEstatus,
  etiquetaEstatus,
  mensajeConfirmacion,
  mensajeDeError,
  normalizarCampos,
  pruebasSentryVisibles,
  urlUsuario,
} from './logica.js'

const formulario = document.querySelector('#formulario')
const cuerpoTabla = document.querySelector('#cuerpo-tabla')
const tabla = document.querySelector('#tabla')
const vacio = document.querySelector('#vacio')
const cargando = document.querySelector('#cargando')
const mensaje = document.querySelector('#mensaje')
const tituloFormulario = document.querySelector('#formulario-titulo')
const botonGuardar = document.querySelector('#boton-guardar')
const botonCancelar = document.querySelector('#boton-cancelar')
const botonErrorWeb = document.querySelector('#boton-error-web')
const botonErrorCorreo = document.querySelector('#boton-error-correo')
const mensajePruebas = document.querySelector('#mensaje-pruebas')
const panelPruebas = document.querySelector('#pruebas-sentry')

let usuarios = []
let idEnEdicion = null

function control(nombre) {
  return formulario.elements.namedItem(nombre)
}

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.textContent = texto
  mensaje.dataset.tipo = tipo
}

function limpiarMensaje() {
  mensaje.textContent = ''
  delete mensaje.dataset.tipo
}

/** Envuelve fetch: un fallo de red no debe romper la vista ni mostrar detalles. */
async function pedir(url, opciones) {
  try {
    return await fetch(url, opciones)
  } catch {
    mostrarMensaje(mensajeDeError(0))
    return null
  }
}

function celda(texto) {
  const td = document.createElement('td')
  td.textContent = texto
  return td
}

function botonAccion(etiqueta, ariaLabel, clase, alPulsar) {
  const boton = document.createElement('button')
  boton.type = 'button'
  boton.className = clase
  boton.textContent = etiqueta
  boton.setAttribute('aria-label', ariaLabel)
  boton.addEventListener('click', alPulsar)
  return boton
}

function render() {
  cuerpoTabla.replaceChildren()

  for (const usuario of usuarios) {
    const fila = document.createElement('tr')
    fila.dataset.id = usuario.id

    const celdaEstatus = document.createElement('td')
    const badge = document.createElement('span')
    badge.className = claseEstatus(usuario.estatus)
    badge.textContent = etiquetaEstatus(usuario.estatus)
    celdaEstatus.append(badge)

    const celdaAcciones = document.createElement('td')
    celdaAcciones.className = 'acciones'
    celdaAcciones.append(
      botonAccion('Editar', `Editar a ${usuario.nombre}`, 'boton-secundario', () => {
        void comenzarEdicion(usuario.id)
      }),
      botonAccion('Eliminar', `Eliminar a ${usuario.nombre}`, 'boton-peligro', () => {
        void eliminarUsuario(usuario)
      }),
    )

    fila.append(
      celda(usuario.nombre),
      celda(usuario.correo),
      celda(usuario.pais),
      celdaEstatus,
      celdaAcciones,
    )
    cuerpoTabla.append(fila)
  }

  tabla.hidden = usuarios.length === 0
  vacio.hidden = usuarios.length !== 0
}

async function cargar() {
  cargando.hidden = false
  const respuesta = await pedir('/api/users')
  if (!respuesta) {
    cargando.hidden = true
    return
  }

  if (!respuesta.ok) {
    cargando.hidden = true
    mostrarMensaje(mensajeDeError(respuesta.status))
    return
  }

  usuarios = await respuesta.json()
  cargando.hidden = true
  render()
}

function salirDeEdicion() {
  idEnEdicion = null
  tituloFormulario.textContent = 'Nuevo usuario'
  botonGuardar.textContent = 'Crear usuario'
  botonCancelar.hidden = true
}

async function comenzarEdicion(id) {
  limpiarMensaje()
  const respuesta = await pedir(urlUsuario(id))
  if (!respuesta) return

  if (respuesta.status === 404) {
    mostrarMensaje(mensajeDeError(404))
    await cargar()
    return
  }

  if (!respuesta.ok) {
    mostrarMensaje(mensajeDeError(respuesta.status))
    return
  }

  const usuario = await respuesta.json()
  idEnEdicion = usuario.id
  control('nombre').value = usuario.nombre
  control('correo').value = usuario.correo
  control('pais').value = usuario.pais
  control('estatus').value = usuario.estatus

  tituloFormulario.textContent = 'Editar usuario'
  botonGuardar.textContent = 'Guardar cambios'
  botonCancelar.hidden = false
  control('nombre').focus()
}

async function eliminarUsuario(usuario) {
  if (!confirm(mensajeConfirmacion(usuario.nombre))) return
  limpiarMensaje()

  const respuesta = await pedir(urlUsuario(usuario.id), { method: 'DELETE' })
  if (!respuesta) return

  if (respuesta.status === 204) {
    usuarios = usuarios.filter((actual) => actual.id !== usuario.id)
    if (idEnEdicion === usuario.id) {
      formulario.reset()
      salirDeEdicion()
    }
    render()
    mostrarMensaje(`Usuario ${usuario.nombre} eliminado.`, 'ok')
    return
  }

  if (respuesta.status === 404) {
    mostrarMensaje(mensajeDeError(404))
    await cargar()
    return
  }

  mostrarMensaje(mensajeDeError(respuesta.status))
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault()
  limpiarMensaje()

  const editando = idEnEdicion !== null
  const datos = normalizarCampos({
    nombre: control('nombre').value,
    correo: control('correo').value,
    pais: control('pais').value,
    estatus: control('estatus').value,
  })

  botonGuardar.disabled = true
  try {
    const respuesta = await pedir(editando ? urlUsuario(idEnEdicion) : '/api/users', {
      method: editando ? 'PATCH' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(datos),
    })
    if (!respuesta) return

    if (respuesta.status === 201 || respuesta.status === 200) {
      formulario.reset()
      salirDeEdicion()
      mostrarMensaje(editando ? 'Usuario actualizado.' : 'Usuario creado.', 'ok')
      await cargar()
      return
    }

    mostrarMensaje(mensajeDeError(respuesta.status))
  } finally {
    botonGuardar.disabled = false
  }
})

botonCancelar.addEventListener('click', () => {
  formulario.reset()
  salirDeEdicion()
  limpiarMensaje()
  control('nombre').focus()
})

function mostrarMensajePruebas(texto) {
  mensajePruebas.textContent = texto
}

/**
 * La tarjeta de pruebas solo se muestra fuera de producción. El entorno se pide
 * a /api/sentry-config (misma fuente que Sentry); si no se puede leer, sigue oculta.
 */
async function configurarPruebasSentry() {
  try {
    const respuesta = await fetch('/api/sentry-config', { cache: 'no-store' })
    if (!respuesta.ok) return

    const config = await respuesta.json()
    if (pruebasSentryVisibles(config.environment)) panelPruebas.hidden = false
  } catch {
    // Sin configuración no se habilitan los errores controlados.
  }
}

/*
 * Errores controlados de la fase 5. Se lanzan sin capturar para que el SDK del
 * navegador los reporte como no manejados; el `beforeSend` de sentry.js
 * reemplaza cualquier correo por [EMAIL] antes de enviarlo.
 */
botonErrorWeb.addEventListener('click', () => {
  mostrarMensajePruebas('Error web lanzado. Revisa la consola y el dashboard de Sentry.')
  throw new Error('error_simulado_web_fase_5')
})

botonErrorCorreo.addEventListener('click', () => {
  // Correo ficticio armado por partes para no parecer un dato real.
  const correo = 'ana' + '@' + 'example' + '.com'
  mostrarMensajePruebas('Error con correo lanzado. En Sentry debe aparecer [EMAIL].')
  throw new Error(`error_simulado_con_correo ${correo}`)
})

void cargar()
void configurarPruebasSentry()
