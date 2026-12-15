import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import Contacto from '../pages/Contacto'

describe('Formulario de contacto', () => {
  let form
  beforeEach(() => {
    const { container } = render(<Contacto />)
    form = container.querySelector('form')
  })
  afterEach(cleanup)

  function escribir(nombre, value) {
    fireEvent.change(form.elements.namedItem(nombre), { target: { value } })
  }

  it('enfoca el primer campo inválido y revalida el dominio al editar', () => {
    fireEvent.submit(form)
    expect(document.activeElement).toBe(form.elements.nombre)
    escribir('nombre', 'Ana')
    escribir('correo', 'ana@example.org')
    fireEvent.blur(form.elements.correo)
    fireEvent.submit(form)
    expect(document.activeElement).toBe(form.elements.correo)
    expect(screen.getByText(/Ingresa un correo/)).toBeTruthy()
    escribir('correo', 'ana@profesor.duoc.cl')
    expect(screen.queryByText(/Ingresa un correo/)).toBeNull()
    fireEvent.submit(form)
    expect(document.activeElement).toBe(form.elements.comentario)
  })

  it('rechaza los excesos de longitud y reinicia los campos tras un envío válido', () => {
    escribir('nombre', 'a'.repeat(101))
    escribir('correo', 'a'.repeat(95) + '@duoc.cl')
    escribir('comentario', 'a'.repeat(501))
    expect(screen.getByText(/nombre debe tener/)).toBeTruthy()
    expect(screen.getByText(/Ingresa un correo/)).toBeTruthy()
    expect(screen.getByText(/comentario debe tener/)).toBeTruthy()
    escribir('nombre', 'Ana')
    escribir('correo', 'ana@gmail.com')
    escribir('asunto', 'pedido')
    escribir('comentario', '¿Hay tortas de chocolate?')
    fireEvent.submit(form)
    const otro = screen.getByRole('button', { name: 'Escribir otro mensaje' })
    expect(document.body.contains(form)).toBeFalse()
    fireEvent.click(otro)
    for (const campo of document.querySelectorAll('form [name]')) {
      expect(campo.value).toBe('')
    }
    expect(screen.getByRole('combobox').value).toBe('')
  })
})
