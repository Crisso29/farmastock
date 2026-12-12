import { MovimientoEntrada } from '@compartido/movimiento';
import { Producto } from '@compartido/producto';

export interface LineaConteo {
  producto: Producto;
  contado: number;
}

/** Si el producto ya está en la lista suma 1; si no, agrega una fila nueva. */
export function agregarEscaneo(lineas: LineaConteo[], producto: Producto): LineaConteo[] {
  const existe = lineas.some((l) => l.producto.id === producto.id);
  return existe
    ? lineas.map((l) => (l.producto.id === producto.id ? { ...l, contado: l.contado + 1 } : l))
    : [...lineas, { producto, contado: 1 }];
}

export const diferencia = (linea: LineaConteo): number =>
  linea.contado - linea.producto.stockActual;

export function describirDiferencia(linea: LineaConteo): string {
  const total = diferencia(linea);
  if (total === 0) return 'Coincide';
  return total > 0 ? `Sobran ${total}` : `Faltan ${-total}`;
}

/** Convierte el conteo en movimientos, comparándolo con el stock vigente del catálogo. */
export function calcularAjustes(lineas: LineaConteo[], catalogo: Producto[]): MovimientoEntrada[] {
  return lineas
    .map((l) => ({ ...l, producto: catalogo.find((p) => p.id === l.producto.id) ?? l.producto }))
    .filter((l) => diferencia(l) !== 0)
    .map((l) => ({
      productoId: l.producto.id,
      tipo: diferencia(l) > 0 ? 'ENTRADA' : 'SALIDA',
      cantidad: Math.abs(diferencia(l)),
      motivo: 'Ajuste por conteo físico',
    }));
}
