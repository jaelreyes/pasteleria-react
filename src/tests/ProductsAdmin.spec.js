// Pruebas de productos en el panel: listar, editar, validar y permisos.
// La vista habla con el backend: se simula con spyOn sobre api.get / api.put.
import {
  render,
  screen,
  fireEvent,
  cleanup,
  within,
} from "@testing-library/react";
import api from "../services/api";
import ProductsAdmin from "../admin/pages/ProductsAdmin";

// Así responde el backend: la categoría viene como objeto y la imagen como imagenUrl.
const productoBackend = {
  id: 1,
  codigo: "TC001",
  nombre: "Torta de Chocolate",
  descripcion: "Bizcocho con ganache.",
  imagenUrl: "/images/productos/TC001.jpg",
  precio: 45000,
  stock: 5,
  stockCritico: 2,
  descuento: 0,
  activo: true,
  categoria: { id: 3, nombre: "Tortas Cuadradas" },
};

const categoriasBackend = [{ id: 3, nombre: "Tortas Cuadradas" }];

function dibujarAdministrador() {
  render(<ProductsAdmin puedeModificar={true} modo="listado" />);
}

function escribir(etiqueta, valor) {
  fireEvent.change(screen.getByLabelText(etiqueta), {
    target: { value: valor },
  });
}

// Espera a que llegue el listado de la API y abre el formulario de edición.
async function editarProducto() {
  fireEvent.click(
    await screen.findByRole("button", { name: "Editar", exact: true })
  );
}

function actualizarProducto() {
  fireEvent.click(screen.getByRole("button", { name: "Actualizar Producto" }));
}

describe("ProductsAdmin", () => {
  let productosEnBackend;

  // Antes de cada prueba: datos limpios del "backend" y red real bloqueada.
  beforeEach(() => {
    productosEnBackend = [{ ...productoBackend }];

    spyOn(api, "get").and.callFake((ruta) => {
      if (ruta === "/productos") return Promise.resolve({ data: productosEnBackend });
      if (ruta === "/categorias") return Promise.resolve({ data: categoriasBackend });
      return Promise.reject(new Error(`GET no previsto: ${ruta}`));
    });

    // PUT /productos/1: el backend guarda y devuelve el producto actualizado.
    spyOn(api, "put").and.callFake((ruta, payload) => {
      const actualizado = { ...productoBackend, ...payload, categoria: categoriasBackend[0] };
      productosEnBackend = [actualizado];
      return Promise.resolve({ data: actualizado });
    });

    spyOn(Element.prototype, "scrollIntoView").and.stub();
    spyOn(XMLHttpRequest.prototype, "open").and.callFake(() => {
      throw new Error("Red real bloqueada");
    });
  });

  afterEach(cleanup);

  it("carga el producto en el formulario y enfoca su nombre", async () => {
    dibujarAdministrador();
    await editarProducto();

    expect(
      screen.getByRole("heading", { name: "Editar Producto Existente" })
    ).toBeTruthy();

    const nombre = screen.getByLabelText("Nombre");

    expect(nombre.value).toBe("Torta de Chocolate");
    expect(screen.getByLabelText("Precio").value).toBe("45000");
    expect(screen.getByLabelText("Stock").value).toBe("5");
    // El select de categoría guarda el ID de la categoría.
    expect(screen.getByLabelText("Categoría").value).toBe("3");
    expect(document.activeElement).toBe(nombre);
    expect(api.get).toHaveBeenCalledWith("/productos");
  });

  it("guarda stock cero con PUT conservando código, imagen y descripción", async () => {
    dibujarAdministrador();
    await editarProducto();
    escribir("Stock", "0");

    actualizarProducto();

    expect(
      await screen.findByText("Producto actualizado correctamente.")
    ).toBeTruthy();

    const [ruta, payload] = api.put.calls.mostRecent().args;
    expect(ruta).toBe("/productos/1");
    expect(payload).toEqual(
      jasmine.objectContaining({
        codigo: "TC001",
        stock: 0,
        imagenUrl: "/images/productos/TC001.jpg",
        descripcion: "Bizcocho con ganache.",
        categoria: { id: 3 },
      })
    );

    const fila = screen.getByRole("row", { name: /Torta de Chocolate/ });
    expect(within(fila).getByText("Agotado")).toBeTruthy();
  });

  it("crea un producto gratuito con solo los campos obligatorios", async () => {
    spyOn(api, "post").and.resolveTo({ data: productoBackend });
    render(<ProductsAdmin puedeModificar={true} modo="nuevo" />);
    await screen.findByRole("option", { name: "Tortas Cuadradas" });
    escribir("Código", "GR0");
    escribir("Nombre", "Muestra");
    escribir("Precio", "0");
    escribir("Stock", "2");
    escribir("Categoría", "3");
    fireEvent.click(screen.getByRole("button", { name: "Guardar Producto" }));
    expect(api.post).toHaveBeenCalledWith("/productos", jasmine.objectContaining({
      codigo: "GR0", precio: 0, descripcion: "", imagenUrl: "", stockCritico: null,
    }));
    await screen.findByText(/Producto (creado|guardado|registrado) correctamente/i);
  });

  it("conserva el umbral omitido al editar y permite cambiarlo expresamente a cero", async () => {
    productosEnBackend[0].stockCritico = null;
    dibujarAdministrador();
    await editarProducto();
    expect(screen.getByLabelText("Stock crítico").value).toBe("");
    escribir("Stock crítico", "0");
    actualizarProducto();
    await screen.findByText("Producto actualizado correctamente.");
    expect(api.put.calls.mostRecent().args[1].stockCritico).toBe(0);
  });

  it("bloquea los límites inválidos antes de actualizar", async () => {
    dibujarAdministrador();
    await editarProducto();
    for (const [campo, valor, original] of [
      ["Código", "AB", "TC001"], ["Precio", "", "0"], ["Precio", "-1", "0"],
      ["Nombre", "N".repeat(101), "Muestra"], ["Descripción", "D".repeat(501), ""],
    ]) {
      escribir(campo, valor);
      actualizarProducto();
      expect(screen.getByRole("alert")).toBeTruthy();
      expect(api.put).not.toHaveBeenCalled();
      escribir(campo, original);
    }
  });

  it("rechaza un stock negativo sin llamar a la API", async () => {
    dibujarAdministrador();
    await editarProducto();
    escribir("Stock", "-1");

    actualizarProducto();

    expect(screen.getByRole("alert").textContent).toContain(
      "El stock debe ser un número entero mayor o igual a cero."
    );
    expect(api.put).not.toHaveBeenCalled();
  });

  it("rechaza descuentos mayores al 100%", async () => {
    dibujarAdministrador();
    await editarProducto();
    escribir("Descuento %", "120");

    actualizarProducto();

    expect(screen.getByRole("alert").textContent).toContain(
      "El descuento debe ser un número entero entre 0 y 100."
    );
    expect(api.put).not.toHaveBeenCalled();
  });

  it("cancelar descarta los cambios sin guardar", async () => {
    dibujarAdministrador();
    await editarProducto();
    escribir("Nombre", "Nombre que no se debe guardar");

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    // El formulario se cierra y vuelve el listado.
    expect(screen.queryByLabelText("Nombre")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Listado de Productos" })
    ).toBeTruthy();
    expect(api.put).not.toHaveBeenCalled();

    // Al editar otra vez, se recupera el nombre original.
    await editarProducto();
    expect(screen.getByLabelText("Nombre").value).toBe("Torta de Chocolate");
  });

  it("muestra el error del backend (409) y mantiene el formulario", async () => {
    // callFake: la promesa rechazada se crea recién cuando la vista llama a la API.
    api.put.and.callFake(() =>
      Promise.reject({
        response: {
          status: 409,
          data: { mensaje: "Ya existe un producto con el código TC001." },
        },
      })
    );

    dibujarAdministrador();
    await editarProducto();
    escribir("Stock", "6");

    actualizarProducto();

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Ya existe un producto con el código TC001."
    );
    expect(screen.getByLabelText("Stock").value).toBe("6");
  });

  it("permite al vendedor consultar sin controles de modificación", async () => {
    render(<ProductsAdmin puedeModificar={false} modo="listado" />);

    expect(await screen.findByText("Torta de Chocolate")).toBeTruthy();
    expect(screen.getByText("Solo consulta")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ver detalle" })).toBeTruthy();

    expect(
      screen.queryByRole("button", { name: "Editar", exact: true })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Eliminar", exact: true })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Guardar Producto" })
    ).toBeNull();
    expect(screen.queryByLabelText("Nombre")).toBeNull();
    expect(api.put).not.toHaveBeenCalled();
  });
});
