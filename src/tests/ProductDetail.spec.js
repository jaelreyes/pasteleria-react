import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import ProductDetail from '../pages/ProductDetail'

describe('Detalle de producto y cantidades del carrito', () => {
  afterEach(cleanup)
  const torta = { id: 8, nombre: 'Torta', stock: 4, precio: 10000, descuento: 10 }

  function abrir(productos, carrito = [], descuentoUsuario = 0) {
    const agregar = jasmine.createSpy('agregar')
    render(
      <MemoryRouter initialEntries={['/productos/8']}>
        <Routes>
          <Route path="/productos/:id" element={
            <ProductDetail productos={productos} carrito={carrito}
              descuentoUsuario={descuentoUsuario} onAgregar={agregar} />
          } />
          <Route path="/carrito" element={<h1>Carrito</h1>} />
        </Routes>
      </MemoryRouter>
    )
    return agregar
  }

  it('ofrece volver al catálogo si el identificador no existe', () => {
    abrir([])
    expect(screen.getByText('Producto no encontrado.')).toBeTruthy()
    expect(screen.getByRole('link').getAttribute('href')).toBe('/productos')
  })

  it('descuenta lo ya reservado, bloquea cantidades inválidas y entrega el precio base al carrito', () => {
    const agregar = abrir([torta], [{ id: 8, cantidad: 2 }], 50)
    const campo = screen.getByLabelText('Cantidad')
    const boton = screen.getByRole('button', { name: 'Añadir al carrito' })
    expect(campo.max).toBe('2')
    expect(screen.getByText('-50%')).toBeTruthy()
    for (const value of ['0', '1.5', '3']) {
      fireEvent.change(campo, { target: { value } })
      expect(boton.disabled).toBeTrue()
      fireEvent.submit(campo.form)
    }
    expect(agregar).not.toHaveBeenCalled()
    fireEvent.change(campo, { target: { value: '2' } })
    fireEvent.click(boton)
    expect(agregar).toHaveBeenCalledOnceWith(torta, 2)
    expect(screen.getByRole('heading').textContent).toBe('Carrito')
  })

  it('permite añadir una unidad gratuita sin etiqueta de descuento', () => {
    const gratis = { ...torta, precio: 0, descuento: 0 }
    const agregar = abrir([gratis])
    expect(screen.queryByText(/%/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Añadir al carrito' }))
    expect(agregar).toHaveBeenCalledOnceWith(gratis, 1)
  })

  it('indica que el producto está agotado y oculta el selector', () => {
    abrir([{ ...torta, stock: 0 }])
    expect(screen.getByText(/producto está agotado/)).toBeTruthy()
    expect(screen.queryByLabelText('Cantidad')).toBeNull()
  })

  it('avisa si todas las unidades disponibles están ya en el carrito', () => {
    abrir([torta], [{ id: 8, cantidad: 4 }])
    expect(screen.getByText(/Ya tienes todas las unidades/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Añadir al carrito' })).toBeNull()
    expect(screen.getByText('Volver a productos').getAttribute('href')).toBe('/productos')
  })
})
