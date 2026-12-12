import { randomUUID } from 'node:crypto';
import jsonServer from 'json-server';
import {
  esStockCritico,
  productoSchema,
  type Producto,
  type ProductoEntrada,
} from '../compartido/producto';
import { ErrorNegocio, soloAdmin } from './errores';
import type { Repositorio } from './repositorio';

/** Consulta unificada: cada filtro se aplica solo si llegó en la URL. */
function filtrar(productos: Producto[], filtros: Record<string, unknown>): Producto[] {
  const { termino, categoria, soloCriticos, activo, sku, codigoBarras } = filtros;
  const texto = String(termino ?? '').toLowerCase();

  return productos.filter(
    (p) =>
      `${p.sku} ${p.nombre} ${p.codigoBarras}`.toLowerCase().includes(texto) &&
      (!categoria || p.categoria === categoria) &&
      (soloCriticos !== 'true' || esStockCritico(p)) &&
      (!activo || String(p.activo) === activo) &&
      (!sku || p.sku === sku) &&
      (!codigoBarras || p.codigoBarras === codigoBarras),
  );
}

export function rutasProductos(repo: Repositorio) {
  const rutas = jsonServer.create();

  const validarUnicidad = (datos: ProductoEntrada, idActual?: string) => {
    const otros = repo.productos.filter((p) => p.id !== idActual);
    if (otros.some((p) => p.sku === datos.sku)) {
      throw new ErrorNegocio(409, `El SKU ${datos.sku} ya existe`);
    }
    if (otros.some((p) => p.codigoBarras === datos.codigoBarras)) {
      throw new ErrorNegocio(409, `El código de barras ${datos.codigoBarras} ya existe`);
    }
  };

  rutas.get('/', (req, res) => {
    res.json(filtrar(repo.productos, req.query));
  });

  rutas.post('/', soloAdmin, (req, res) => {
    const datos = productoSchema.parse(req.body);
    validarUnicidad(datos);
    const producto: Producto = { ...datos, id: randomUUID(), stockActual: 0, activo: true };
    repo.agregarProducto(producto);
    res.status(201).json(producto);
  });

  rutas.put('/:id', soloAdmin, (req, res) => {
    const producto = repo.producto(req.params['id']);
    // El SKU no cambia nunca: se ignora el que envíe el cliente.
    const datos = productoSchema.parse({ ...req.body, sku: producto.sku });
    validarUnicidad(datos, producto.id);
    repo.actualizarProducto(producto, datos);
    res.json(producto);
  });

  rutas.delete('/:id', soloAdmin, (req, res) => {
    const producto = repo.producto(req.params['id']);
    const tieneHistorial = repo.movimientosDe(producto.id).length > 0;
    if (tieneHistorial) {
      repo.actualizarProducto(producto, { activo: false });
    } else {
      repo.quitarProducto(producto);
    }
    res.status(204).end();
  });

  return rutas;
}
