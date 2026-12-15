import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Container,
  Card,
  Form,
  Row,
  Col,
  Button,
  Alert,
} from "react-bootstrap";
import { crearUsuario as crearUsuarioApi } from "../../services/usuarioService";
import { mensajeError } from "../../services/api";
import regionesComunas from "../../data/regiones-comunas";
import { normalizarRun } from "../../utils/validaciones";
import { erroresAlEditar, validarFormularioUsuario } from "../../utils/formularioUsuario";

// Campos vacíos del formulario.
const datosIniciales = {
  run: "",
  nombre: "",
  apellidos: "",
  correo: "",
  fechaNacimiento: "",
  telefono: "",
  region: "",
  comuna: "",
  direccion: "",
  password: "",
  confirmPassword: "",
  codigoPromocional: "",
  rol: "cliente",
};

const ROLES = {
  admin: "Administrador",
  vendedor: "Vendedor",
  cliente: "Cliente",
};

// Campos de texto del formulario; se dibujan con map.
const campos = [
  {
    nombre: "run",
    etiqueta: "RUN *",
    placeholder: "190110222",
    maxLength: 9,
    required: true,
  },
  {
    nombre: "nombre",
    autoComplete: "given-name",
    etiqueta: "Nombre *",
    maxLength: 50,
    required: true,
  },
  {
    nombre: "apellidos",
    autoComplete: "family-name",
    etiqueta: "Apellidos *",
    maxLength: 100,
    required: true,
  },
  {
    nombre: "correo",
    autoComplete: "email",
    etiqueta: "Correo electrónico *",
    type: "email",
    maxLength: 100,
    required: true,
  },
  {
    nombre: "fechaNacimiento",
    autoComplete: "bday",
    etiqueta: "Fecha de nacimiento",
    type: "date",
  },
  {
    nombre: "telefono",
    autoComplete: "tel",
    etiqueta: "Teléfono",
    type: "tel",
    maxLength: 20,
  },
  {
    nombre: "direccion",
    autoComplete: "street-address",
    etiqueta: "Dirección *",
    maxLength: 300,
    required: true,
  },
  {
    nombre: "codigoPromocional",
    etiqueta: "Código promocional",
    placeholder: "FELICES50",
  },
  {
    nombre: "password",
    etiqueta: "Contraseña *",
    type: "password",
    autoComplete: "new-password",
    maxLength: 10,
    required: true,
  },
  {
    nombre: "confirmPassword",
    etiqueta: "Confirmar contraseña *",
    type: "password",
    autoComplete: "new-password",
    maxLength: 10,
    required: true,
  },
];

// Crear usuario desde el panel (solo Administrador); permite elegir el rol.
export default function UserCreateAdmin() {
  const [datos, setDatos] = useState({ ...datosIniciales });
  const [error, setError] = useState("");
  const [erroresCampos, setErroresCampos] = useState({});
  const [creado, setCreado] = useState(false);
  const navigate = useNavigate();

  const regionSeleccionada = regionesComunas.find(
    (item) => item.region === datos.region
  );

  const comunas = regionSeleccionada
    ? [...new Set(regionSeleccionada.comunas)]
    : [];

  // Formulario controlado; al cambiar de región se limpia la comuna.
  function actualizarCampo(evento) {
    const { name, value } = evento.target;

    const siguientes = {
      ...datos,
      [name]: value,
      ...(name === "region" ? { comuna: "" } : {}),
    };
    setDatos(siguientes);
    setErroresCampos(previos => erroresAlEditar(previos, siguientes, name));
    setError("");
  }

  // Valida los datos, revisa correo y RUN repetidos y guarda el usuario.
  async function crearUsuario(evento) {
    evento.preventDefault();

    if (creado) return;

    setError("");

    const run = normalizarRun(datos.run);
    const nombre = datos.nombre.trim();
    const apellidos = datos.apellidos.trim();
    const correo = datos.correo.trim().toLowerCase();
    const direccion = datos.direccion.trim();
    const codigo = datos.codigoPromocional.trim().toUpperCase();

    const errores = validarFormularioUsuario(datos);
    setErroresCampos(errores);
    if (Object.keys(errores).length) return;

    try {
      // El backend valida correo/RUN repetidos, encripta la contraseña y calcula beneficios.
      await crearUsuarioApi({
        run,
        nombre,
        apellidos,
        correo,
        password: datos.password,
        fechaNacimiento: datos.fechaNacimiento || null,
        telefono: datos.telefono.replace(/\s/g, "") || null,
        region: datos.region,
        comuna: datos.comuna,
        direccion,
        codigoPromocional: codigo,
        rol: datos.rol,
      });

      setCreado(true);
      setDatos({ ...datosIniciales });
    } catch (err) {
      setError(mensajeError(err, "No se pudo crear el usuario."));
    }
  }


  return (
    <Container className="my-4" style={{ maxWidth: "900px" }}>
      <h2 className="fw-bold" style={{ color: "#8b4513" }}>
        Crear usuario
      </h2>

      <p className="text-muted">
        Registra una cuenta y asigna su rol en el sistema.
      </p>

      {/* Confirmación o formulario */}
      {creado ? (
        <Alert variant="success" role="status">
          <Alert.Heading>Usuario creado correctamente</Alert.Heading>
          <p>La cuenta ya está disponible para iniciar sesión.</p>

          <Button as={Link} to="/admin/usuarios" variant="success">
            Volver a Usuarios
          </Button>
        </Alert>
      ) : (
        <Card className="shadow-sm border-0 p-4">
          {(error || Object.keys(erroresCampos).length > 0) && (
            <Alert variant="danger" role="alert">
              {error || Object.values(erroresCampos)[0]}
            </Alert>
          )}

          <Form noValidate onSubmit={crearUsuario}>
            <p className="small text-muted">
              Los campos marcados con * son obligatorios.
            </p>

            <Row className="g-3">
              {/* Campos de texto generados desde el arreglo campos */}
              {campos.map((campo) => {
                const { nombre, etiqueta, ...propiedades } = campo;

                return (
                  <Col xs={12} md={6} key={nombre}>
                    <Form.Group controlId={`nuevo-usuario-${nombre}`}>
                      <Form.Label>{etiqueta}</Form.Label>

                      <Form.Control
                        {...propiedades}
                        name={nombre}
                        value={datos[nombre]}
                        onChange={actualizarCampo}
                      />
                    </Form.Group>
                  </Col>
                );
              })}

              <Col xs={12} md={6}>
                <Form.Group controlId="nuevo-usuario-region">
                  <Form.Label>Región *</Form.Label>

                  <Form.Select
                    name="region"
                    autoComplete="address-level1"
                    value={datos.region}
                    onChange={actualizarCampo}
                    required
                  >
                    <option value="">Selecciona una región</option>

                    {regionesComunas.map((item) => (
                      <option key={item.region} value={item.region}>
                        {item.region}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col xs={12} md={6}>
                <Form.Group controlId="nuevo-usuario-comuna">
                  <Form.Label>Comuna *</Form.Label>

                  <Form.Select
                    name="comuna"
                    autoComplete="address-level2"
                    value={datos.comuna}
                    onChange={actualizarCampo}
                    disabled={!datos.region}
                    required
                  >
                    <option value="">Selecciona una comuna</option>

                    {comunas.map((comuna) => (
                      <option key={comuna} value={comuna}>
                        {comuna}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col xs={12}>
                <Form.Group controlId="nuevo-usuario-rol">
                  <Form.Label>Rol *</Form.Label>

                  <Form.Select
                    name="rol"
                    value={datos.rol}
                    onChange={actualizarCampo}
                    required
                  >
                    {Object.entries(ROLES).map(([valor, etiqueta]) => (
                      <option key={valor} value={valor}>
                        {etiqueta}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/admin/usuarios")}
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                style={{ background: "#8b4513", border: "none" }}
              >
                Crear usuario
              </Button>
            </div>
          </Form>
        </Card>
      )}
    </Container>
  );
}