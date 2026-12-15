import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import UserCreateAdmin from '../admin/pages/UserCreateAdmin'
import api from '../services/api'

describe('Alta de usuarios desde administración', () => {
  let formulario
  beforeEach(() => {
    spyOn(api, 'post').and.resolveTo({ data: { id: 9 } })
    render(
      <MemoryRouter initialEntries={['/admin/usuarios/nuevo']}>
        <Routes>
          <Route path="/admin/usuarios/nuevo" element={<UserCreateAdmin />} />
          <Route path="/admin/usuarios" element={<p>Listado de cuentas</p>} />
        </Routes>
      </MemoryRouter>
    )
    formulario = screen.getByRole('button', { name: 'Crear usuario' }).form
  })
  afterEach(cleanup)

  function cambiar(datos) {
    for (const [nombre, value] of Object.entries(datos)) {
      fireEvent.change(formulario.elements.namedItem(nombre), { target: { value } })
    }
  }

  function completar() {
    const clave = 'x'.repeat(6)
    cambiar({
      run: '190110222', nombre: ' Ana ', apellidos: ' Soto ', correo: 'ANA@DUOC.CL',
      direccion: ' Calle Uno 12 ', region: 'Tarapacá', comuna: 'Iquique',
      password: clave, confirmPassword: clave,
    })
  }

  it('bloquea el envío incompleto y limpia la comuna al cambiar de región', () => {
    expect(formulario.elements.comuna.disabled).toBeTrue()
    cambiar({ region: 'Arica y Parinacota', comuna: 'Arica' })
    expect(formulario.elements.comuna.value).toBe('Arica')
    cambiar({ region: 'Tarapacá', run: '190110223' })
    expect(formulario.elements.comuna.value).toBe('')
    expect(screen.queryByRole('option', { name: 'Arica' })).toBeNull()
    fireEvent.submit(formulario)
    expect(screen.getByText(/Ingresa un RUN válido/)).toBeTruthy()
    expect(api.post).not.toHaveBeenCalled()
    cambiar({ run: '190110222' })
    expect(screen.queryByText(/Ingresa un RUN válido/)).toBeNull()
  })

  it('normaliza los datos del vendedor y sustituye el formulario por la confirmación', async () => {
    completar()
    cambiar({
      rol: 'vendedor', telefono: '9876 5432', fechaNacimiento: '1990-02-01',
      codigoPromocional: ' felices50 ',
    })
    fireEvent.submit(formulario)
    expect(await screen.findByText('Usuario creado correctamente')).toBeTruthy()
    expect(api.post).toHaveBeenCalledWith('/usuarios', jasmine.objectContaining({
      rol: 'vendedor', nombre: 'Ana', apellidos: 'Soto', correo: 'ana@duoc.cl',
      telefono: '98765432', codigoPromocional: 'FELICES50', direccion: 'Calle Uno 12',
      region: 'Tarapacá', comuna: 'Iquique', fechaNacimiento: '1990-02-01',
    }))
    expect(screen.queryByRole('button', { name: 'Crear usuario' })).toBeNull()
  })

  it('permite corregir un correo duplicado sin perder la cuenta en edición', async () => {
    completar()
    api.post.and.rejectWith({ response: { status: 409, data: { mensaje: 'Correo repetido' } } })
    fireEvent.submit(formulario)
    expect(await screen.findByText(/Correo repetido/)).toBeTruthy()
    expect(formulario.elements.comuna.value).toBe('Iquique')
    cambiar({ correo: 'otra@gmail.com' })
    expect(screen.queryByText(/Correo repetido/)).toBeNull()
    api.post.and.resolveTo({ data: { id: 10 } })
    fireEvent.submit(formulario)
    expect(await screen.findByText('Usuario creado correctamente')).toBeTruthy()
    expect(api.post.calls.mostRecent().args[1]).toEqual(jasmine.objectContaining({
      correo: 'otra@gmail.com', rol: 'cliente', telefono: null, fechaNacimiento: null,
    }))
  })

  it('vuelve al listado sin crear una cuenta al cancelar', () => {
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByText('Listado de cuentas')).toBeTruthy()
    expect(api.post).not.toHaveBeenCalled()
  })
})
