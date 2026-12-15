// Solo se aceptan correos de estos dominios.
// Validaciones de formularios (registro, login, contacto, checkout).
const dominiosPermitidos = [
  'duoc.cl',
  'profesor.duoc.cl',
  'gmail.com',
]

// Quita puntos, guiones y espacios para comparar los RUN.
export function normalizarRun(run) {
  return run.replace(/[.\-\s]/g, '').toUpperCase()
}

// Calcula el dígito verificador con el algoritmo módulo 11.
function calcularDV(cuerpo) {
  let suma = 0
  let multiplicador = 2

  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplicador
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1
  }

  const resultado = 11 - (suma % 11)

  if (resultado === 11) return '0'
  if (resultado === 10) return 'K'

  return String(resultado)
}

// RUN válido: largo correcto, solo números y dígito verificador correcto.
export function validarRun(run) {
  if (typeof run !== 'string' || !/^[0-9]{6,8}[0-9Kk]$/.test(run)) return false
  return run.slice(-1).toUpperCase() === calcularDV(run.slice(0, -1))
}

// Revisa el formato del correo y que su dominio esté permitido.
export function validarCorreo(correo) {
  const limpio = correo.trim().toLowerCase()
  const formato = /^[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

  if (limpio.length > 100 || !formato.test(limpio)) {
    return false
  }

  const dominio = limpio.split('@')[1]
  return dominiosPermitidos.includes(dominio)
}

// La contraseña debe tener entre 4 y 10 caracteres.
export function validarPassword(password) {
  return password.trim() !== "" && password.length >= 4 && password.length <= 10
}

// Teléfono opcional: si viene, entre 8 y 15 dígitos.
export function validarTelefono(telefono) {
  const limpio = telefono.trim()

  // El teléfono es opcional.
  if (limpio === '') return true

  if (limpio.length > 20 || !/^[\d\s+()-]+$/.test(limpio)) {
    return false
  }

  const digitos = limpio.replace(/\D/g, '')
  return digitos.length >= 8 && digitos.length <= 15
}

// Edad en años cumplidos a partir de la fecha de nacimiento.
export function calcularEdad(fechaTexto) {
  const nacimiento = new Date(`${fechaTexto}T00:00:00`)
  const hoy = new Date()

  let edad = hoy.getFullYear() - nacimiento.getFullYear()
  const diferenciaMes = hoy.getMonth() - nacimiento.getMonth()

  if (
    diferenciaMes < 0 ||
    (diferenciaMes === 0 && hoy.getDate() < nacimiento.getDate())
  ) {
    edad--
  }

  return edad
}