import { Movimiento, calcularStock } from '@compartido/movimiento';

export interface FilaKardex extends Movimiento {
  /** Unidades que suma (positivo) o resta (negativo). */
  cambio: number;
  /** Stock que quedó después del movimiento. */
  saldo: number;
}

/** Recibe los movimientos del más reciente al más antiguo y calcula el saldo de cada uno. */
export function conSaldo(movimientos: Movimiento[]): FilaKardex[] {
  return movimientos.map((movimiento, i) => ({
    ...movimiento,
    cambio: calcularStock([movimiento]),
    saldo: calcularStock(movimientos.slice(i)),
  }));
}
