import { calcularStock, type Movimiento } from '../compartido/movimiento';
import type { Producto } from '../compartido/producto';
import { ErrorNegocio } from './errores';

export interface Datos {
  productos: Producto[];
  movimientos: Movimiento[];
}

interface BaseDatos {
  getState(): Datos;
  write(): unknown;
}

/** Patrón Repository: aísla a las rutas de cómo guarda los datos JSON Server. */
export class Repositorio {
  constructor(private readonly bd: BaseDatos) {}

  get productos(): Producto[] {
    return this.bd.getState().productos;
  }

  get movimientos(): Movimiento[] {
    return this.bd.getState().movimientos;
  }

  producto(id: string): Producto {
    const producto = this.productos.find((p) => p.id === id);
    if (!producto) throw new ErrorNegocio(404, 'El producto no existe');
    return producto;
  }

  movimientosDe(productoId: string): Movimiento[] {
    return this.movimientos.filter((m) => m.productoId === productoId);
  }

  agregarProducto(producto: Producto): void {
    this.productos.push(producto);
    this.bd.write();
  }

  actualizarProducto(producto: Producto, cambios: Partial<Producto>): void {
    Object.assign(producto, cambios);
    this.bd.write();
  }

  quitarProducto(producto: Producto): void {
    this.productos.splice(this.productos.indexOf(producto), 1);
    this.bd.write();
  }

  /** Agrega al kardex y recalcula el stock; rechaza si quedaría negativo. */
  agregarMovimiento(movimiento: Movimiento): void {
    const producto = this.producto(movimiento.productoId);
    const stock = calcularStock([...this.movimientosDe(producto.id), movimiento]);
    if (stock < 0) {
      throw new ErrorNegocio(409, `Stock insuficiente: quedan ${producto.stockActual} unidades`);
    }
    this.movimientos.push(movimiento);
    this.actualizarProducto(producto, { stockActual: stock });
  }
}
