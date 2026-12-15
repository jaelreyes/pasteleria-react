# Pastelería 1000 Sabores · Frontend

Tienda en línea con catálogo, carrito y pago simulado. Permite buscar productos, filtrar por categoría, revisar descuentos y consultar pedidos. La sesión y el carrito se conservan al recargar la página.

La interfaz usa React, Vite, React Router, Bootstrap y React Bootstrap. Axios conecta la tienda con la [API de Spring Boot](https://github.com/krhisteel/pasteleria-backend).

## Roles

| Rol | Acceso |
| --- | --- |
| ADMIN | Gestiona productos, categorías, usuarios y órdenes. Consulta reportes. |
| VENDEDOR | Consulta productos, órdenes y detalles de boletas sin modificar datos. |
| CLIENTE | Realiza compras y consulta sus propios pedidos. |

## Ejecución local

Usa npm y una versión compatible de Node.js, por ejemplo la 22.13 o la 24. Inicia primero el [backend](https://github.com/krhisteel/pasteleria-backend).

Abre PowerShell en `pasteleria-react` e instala las dependencias antes de iniciar Vite.

```powershell
npm ci
npm run dev -- --host localhost --port 5173 --strictPort
```

Abre [la tienda](http://localhost:5173). Por defecto, React usa `http://localhost:8080/api/v1`. Si la API está en otra dirección, define `VITE_API_URL` antes de iniciar Vite.

## Pruebas y cobertura

Ejecuta `npm test` con Chrome instalado. La última ejecución del EFT registró **302 pruebas aprobadas** con Jasmine y Karma.

| Sentencias | Ramas | Funciones | Líneas |
| --- | --- | --- | --- |
| 81,93 % | 80,00 % | 80,28 % | 82,97 % |

La cobertura corresponde a 48 archivos instrumentados en `src/admin`, `src/components`, `src/data`, `src/pages` y `src/utils`. Quedan fuera `src/services`, `App.jsx` y `main.jsx`. El informe se genera en `coverage/html/index.html`.

Para revisar el código usa `npm run lint`. Para compilar la aplicación en `dist/`, usa `npm run build`.

[Documentación del EFT](docs/EFT/)

## Equipo

Duoc UC · Desarrollo Fullstack II (DSY1104) · Sección 003D

Examen Final Transversal (EFT)

- **Integrantes:** Jael Reyes, Aileen Oyaneder y Benjamin Riquelme Pozo.
- **Docente:** Víctor Hugo Gómez Atabales.
