// Pruebas de la boleta de una orden y del historial de compras de un usuario.
// Las vistas piden los datos al backend: se simula GET /boletas y GET /boletas/{id}.
import { render, screen, cleanup } from "@testing-library/react";
import api from "../services/api";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import BoletaAdmin from "../admin/pages/BoletaAdmin";
import HistorialUsuario from "../admin/pages/HistorialUsuario";

const ordenes = [
  {
    id: "ORD-1",
    fecha: "2026-10-20T15:00:00.000Z",
    nombre: "Ana Soto",
    email: "ana@gmail.com",
    telefono: "+56 9 1234 5678",
    direccion: "Las Flores 123, Viña del Mar, Valparaíso",
    indicaciones: "Dejar con el conserje",
    estado: "completado",
    ahorro: 5000,
    total: 40000,
    productos: [{ id: 1, nombre: "Torta de Frutas", cantidad: 1, precioFinal: 40000 }],
  },
  {
    id: "ORD-2",
    fecha: "2026-10-21T15:00:00.000Z",
    nombre: "Ana Soto",
    email: "ana@gmail.com",
    estado: "cancelado",
    total: 9000,
    productos: [],
  },
  {
    id: "ORD-3",
    nombre: "Luis",
    email: "luis@gmail.com",
    total: 5000,
    productos: [],
  },
];

function dibujar(ruta) {
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin/ordenes/:id" element={<BoletaAdmin />} />
        <Route path="/admin/usuarios/:correo/historial" element={<HistorialUsuario />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Boleta e historial de compras", () => {
  // Antes de cada prueba: prepara datos limpios y los mocks.
  beforeEach(() => {
    spyOn(api, "get").and.callFake((ruta) => {
      if (ruta === "/boletas") return Promise.resolve({ data: ordenes });
      const orden = ordenes.find((o) => ruta === `/boletas/${o.id}`);
      if (orden) return Promise.resolve({ data: orden });
      // Orden inexistente: el backend responde 404.
      return Promise.reject({ response: { status: 404, data: {} } });
    });
    spyOn(XMLHttpRequest.prototype, "open").and.callFake(() => {
      throw new Error("Red real bloqueada");
    });
  });

  afterEach(cleanup);

  it("la boleta muestra cliente, productos y total de la orden", async () => {
    dibujar("/admin/ordenes/ORD-1");

    expect(await screen.findByText("ORD-1", { exact: false })).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith("/boletas/ORD-1");
    expect(screen.getByText("Las Flores 123, Viña del Mar, Valparaíso")).toBeTruthy();
    expect(screen.getByText("Indicaciones: Dejar con el conserje")).toBeTruthy();
    expect(screen.getByRole("cell", { name: "Torta de Frutas" })).toBeTruthy();
    expect(screen.getByText("Total: $40.000")).toBeTruthy();
    expect(screen.getByText("Entregado")).toBeTruthy();
  });

  it("la boleta avisa si la orden no existe", async () => {
    dibujar("/admin/ordenes/NO-EXISTE");
    expect(await screen.findByText(/No encontramos la orden NO-EXISTE/)).toBeTruthy();
  });

  it("el historial muestra solo las compras del usuario", async () => {
    dibujar("/admin/usuarios/ana%40gmail.com/historial");

    // La tabla muestra el número de orden con "#" delante.
    expect(await screen.findByRole("cell", { name: "#ORD-1" })).toBeTruthy();
    expect(screen.getByRole("cell", { name: "#ORD-2" })).toBeTruthy();
    expect(screen.queryByRole("cell", { name: "#ORD-3" })).toBeNull();
  });

  it("el total comprado no suma las órdenes canceladas", async () => {
    dibujar("/admin/usuarios/ana%40gmail.com/historial");
    expect(await screen.findByText("Total comprado: $40.000")).toBeTruthy();
  });

  it("cada compra enlaza a su boleta", async () => {
    dibujar("/admin/usuarios/ana%40gmail.com/historial");

    const enlaces = await screen.findAllByRole("link", { name: "Ver boleta" });
    expect(enlaces[0].getAttribute("href")).toBe("/admin/ordenes/ORD-1");
  });

  it("avisa cuando el usuario no tiene compras", async () => {
    dibujar("/admin/usuarios/nadie%40gmail.com/historial");
    expect(await screen.findByText("Este usuario todavía no tiene compras.")).toBeTruthy();
  });
});