import { randomUUID } from 'node:crypto';
import jsonServer from 'json-server';
import { movimientoSchema, tipoInverso, type Movimiento } from '../compartido/movimiento';
import { ErrorNegocio, soloAdmin } from './errores';
import type { Repositorio } from './repositorio';

export function rutasMovimientos(repo: Repositorio) {
  const rutas = jsonServer.create();

  const registrar = (datos: Omit<Movimiento, 'id' | 'fecha'>): Movimiento => {
    const movimiento = { ...datos, id: randomUUID(), fecha: new Date().toISOString() };
    repo.agregarMovimiento(movimiento);
    return movimiento;
  };

  rutas.post('/', (req, res) => {
    const datos = movimientoSchema.parse(req.body);
    if (!repo.producto(datos.productoId).activo) {
      throw new ErrorNegocio(409, 'El producto está descontinuado');
    }
    res.status(201).json(registrar(datos));
  });

  /** Un error no se edita: se corrige con un movimiento inverso. */
  rutas.post('/:id/reversion', soloAdmin, (req, res) => {
    const original = repo.movimientos.find((m) => m.id === req.params['id']);
    if (!original) throw new ErrorNegocio(404, 'El movimiento no existe');
    if (original.revierteA || repo.movimientos.some((m) => m.revierteA === original.id)) {
      throw new ErrorNegocio(409, 'Este movimiento ya fue revertido o es una reversión');
    }
    const inverso = registrar({
      productoId: original.productoId,
      tipo: tipoInverso(original.tipo),
      cantidad: original.cantidad,
      motivo: `Reversión: ${original.motivo}`,
      revierteA: original.id,
    });
    res.status(201).json(inverso);
  });

  return rutas;
}
