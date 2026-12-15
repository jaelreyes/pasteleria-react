import regionesComunas from "../data/regiones-comunas";
import { calcularEdad, validarCorreo, validarPassword, validarRun, validarTelefono } from "./validaciones";

// Revisa cada campo y devuelve un objeto con los errores.
export function validarFormularioUsuario(datos, { edicion = false, permiteRunVacio = false } = {}) {
  const region = regionesComunas.find(item => item.region === datos.region);
  const nuevosErrores = {};

  // RUN con dígito verificador correcto.
  if (!(permiteRunVacio && datos.run === "") && !validarRun(datos.run)) {
    nuevosErrores.run =
      "Ingresa un RUN válido de 7 a 9 caracteres, sin puntos ni guion.";
  }

  // Nombre y apellidos obligatorios, con largo máximo.
  const nombre = datos.nombre.trim();

  if (nombre.length < 2 || nombre.length > 50) {
    nuevosErrores.nombre =
      "El nombre debe tener entre 2 y 50 caracteres.";
  }

  const apellidos = datos.apellidos.trim();

  if (!apellidos || apellidos.length > 100) {
    nuevosErrores.apellidos =
      "Los apellidos son obligatorios, máximo 100 caracteres.";
  }

  // Correo con dominio permitido.
  if (!validarCorreo(datos.correo)) {
    nuevosErrores.correo =
      "Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.";
  }

  // Fecha opcional: si viene, no puede ser futura ni de más de 120 años.
  if (datos.fechaNacimiento) {
    const fecha = new Date(`${datos.fechaNacimiento}T00:00:00`);

    if (
      Number.isNaN(fecha.getTime()) ||
      fecha > new Date() ||
      calcularEdad(datos.fechaNacimiento) > 120
    ) {
      nuevosErrores.fechaNacimiento =
        "Ingresa una fecha de nacimiento válida.";
    }
  }

  if ((!edicion || datos.region) && !region) {
    nuevosErrores.region = "Selecciona una región.";
  }

  if ((!edicion || datos.region || datos.comuna) && !region?.comunas.includes(datos.comuna)) {
    nuevosErrores.comuna =
      "Selecciona una comuna de la región elegida.";
  }

  // Región, comuna y dirección obligatorias.
  const direccion = datos.direccion.trim();

  if (!direccion || direccion.length > 300) {
    nuevosErrores.direccion =
      "La dirección es obligatoria, máximo 300 caracteres.";
  }

  if (!validarTelefono(datos.telefono)) {
    nuevosErrores.telefono =
      "Ingresa un teléfono válido de 8 a 15 dígitos.";
  }

  // Contraseña de 4 a 10 caracteres y confirmación igual.
  if (!edicion && !validarPassword(datos.password)) {
    nuevosErrores.password =
      "La contraseña debe tener entre 4 y 10 caracteres.";
  }

  if (!edicion && (!datos.confirmPassword || datos.confirmPassword !== datos.password)) {
    nuevosErrores.confirmPassword =
      "Las contraseñas deben coincidir.";
  }

  const codigo = datos.codigoPromocional?.trim().toUpperCase();

  // El código promocional es opcional; el único válido es FELICES50.
  if (codigo && codigo !== "FELICES50") {
    nuevosErrores.codigoPromocional =
      "El código vigente es FELICES50.";
  }

  if (datos.rol !== undefined && !["admin", "vendedor", "cliente"].includes(datos.rol)) {
    nuevosErrores.rol = "Selecciona un rol válido.";
  }
  return nuevosErrores;
}

// Revisa el campo modificado, los errores visibles y los campos que dependen de él.
export function erroresAlEditar(anteriores, datos, campo, opciones) {
  const errores = validarFormularioUsuario(datos, opciones);
  const revisar = new Set([...Object.keys(anteriores), campo]);
  if (campo === "password" && datos.confirmPassword) revisar.add("confirmPassword");
  if (campo === "region" && datos.comuna) revisar.add("comuna");
  return Object.fromEntries(Object.entries(errores).filter(([nombre]) => revisar.has(nombre)));
}
