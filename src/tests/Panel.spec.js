import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import AdminHome from '../admin/pages/AdminHome'
import AdminProfile from '../admin/pages/AdminProfile'
import api from '../services/api'

describe('Indicadores de AdminHome', () => {
  afterEach(cleanup)

  function indicador(titulo) {
    return within(screen.getByRole('heading', { name: titulo }).closest('article'))
  }

  it('cuenta usuarios y usa el umbral por defecto si falta o es inválido, respetando el cero', async () => {
    const productos = [
      { stock: 5, stockCritico: null },
      { stock: 1, stockCritico: 0 },
      { stock: 0, stockCritico: 0 },
      { stock: 9, stockCritico: 8 },
      { stock: 4, stockCritico: -1 },
    ]
    spyOn(api, 'get').and.callFake(async ruta => ({
      data: ruta === '/productos' ? productos : [{ id: 1 }],
    }))
    render(<MemoryRouter><AdminHome esAdministrador /></MemoryRouter>)
    expect(await indicador('Usuarios').findByText('1')).toBeTruthy()
    expect(api.get).toHaveBeenCalledWith('/usuarios')
    expect(indicador('Stock crítico').getByText('3')).toBeTruthy()
    expect(indicador('Unidades en stock').getByText('19')).toBeTruthy()
    expect(screen.getByText('Nuevo usuario').getAttribute('href')).toBe('/admin/usuarios/nuevo')
  })

  it('actualiza el inventario del vendedor sin consultar usuarios y conserva el último resumen si falla la red', async () => {
    spyOn(api, 'get').and.resolveTo({ data: [{ stock: 7 }] })
    render(<MemoryRouter><AdminHome /></MemoryRouter>)
    const stock = indicador('Unidades en stock')
    expect(await stock.findByText('7')).toBeTruthy()
    expect(screen.queryByText('Nuevo producto')).toBeNull()
    expect(screen.queryByText('Usuarios')).toBeNull()
    const boton = screen.getByRole('button', { name: 'Actualizar resumen' })
    api.get.and.resolveTo({ data: [{ stock: 3, stockCritico: '' }] })
    fireEvent.click(boton)
    expect(await stock.findByText('3')).toBeTruthy()
    api.get.and.rejectWith(new Error('Sin conexión'))
    await act(async () => { fireEvent.click(boton) })
    expect(stock.getByText('3')).toBeTruthy()
    expect(api.get.calls.allArgs()).toEqual([['/productos'], ['/productos'], ['/productos']])
  })
})

describe('Datos y permisos de AdminProfile', () => {
  afterEach(cleanup)

  function abrirPerfil(usuario) {
    spyOn(Storage.prototype, 'getItem').and.callFake(clave =>
      clave === 'usuarioActivo' ? JSON.stringify(usuario) : null
    )
    render(
      <MemoryRouter initialEntries={['/admin/perfil']}>
        <Routes>
          <Route path="/admin/perfil" element={<AdminProfile />} />
          <Route path="/login" element={<p>Acceso</p>} />
          <Route path="/" element={<p>Tienda</p>} />
        </Routes>
      </MemoryRouter>
    )
  }

  it('muestra los permisos de usuarios y respeta la ausencia de RUN en la cuenta administrativa', () => {
    abrirPerfil({ rol: 'ADMIN', nombre: 'Ana', apellidos: 'Soto', correo: 'ana@duoc.cl' })
    expect(screen.getByText('Ana Soto')).toBeTruthy()
    expect(screen.getByText('ana@duoc.cl')).toBeTruthy()
    expect(screen.getByText('Sin registrar')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Usuarios' })).toBeTruthy()
  })

  it('reconoce el tipo vendedor sin mostrar gestión de usuarios', () => {
    abrirPerfil({ tipo: 'Vendedor', run: '190110222' })
    expect(screen.getByText('190110222')).toBeTruthy()
    expect(screen.getByText('Sin correo registrado')).toBeTruthy()
    expect(screen.getByText(/Consultar productos, revisar/)).toBeTruthy()
    expect(screen.queryByText('Usuarios')).toBeNull()
  })

  for (const [usuario, destino] of [[null, 'Acceso'], [{ rol: 'cliente' }, 'Tienda'], [{}, 'Tienda']]) {
    it('redirige a ' + destino + ' con sesión ' + JSON.stringify(usuario), () => {
      abrirPerfil(usuario)
      expect(screen.getByText(destino)).toBeTruthy()
      expect(screen.queryByText('Datos de la sesión')).toBeNull()
    })
  }
})
