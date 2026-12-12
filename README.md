# FarmaStock

Inventario de farmacia con Angular 20, Angular Material y JSON Server (Laboratorio 14, IS-882).

## Ejecutar

```bash
npm install
npm start            # API en :3000 y web en http://localhost:4200
```

Con Docker: `docker compose up --build` y abrir http://localhost:8080

## Probar

```bash
npm test -- --watch=false --browsers=ChromeHeadless   # Angular (Jasmine)
npm run test:api                                      # Reglas de la API
```

## Estructura

| Carpeta | Responsabilidad |
|---|---|
| `compartido/` | Reglas de negocio en Zod, usadas por la web y la API |
| `api/` | JSON Server con kardex, códigos únicos, borrado lógico y permisos |
| `src/app/core/` | Errores, sesión, avisos, confirmaciones y validadores |
| `src/app/productos/` | Listado con RxJS, modal y servicio HTTP |
| `src/app/movimientos/` | Kardex y cola offline FIFO |
| `src/app/conteo/` | Conteo físico por escaneo |

El rol se elige en la barra superior y es una simulación: no hay inicio de sesión real.
