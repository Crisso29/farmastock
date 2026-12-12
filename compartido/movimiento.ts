import { z } from 'zod';

/** Reglas del kardex, compartidas por la web y la API. */
export const TIPOS_MOVIMIENTO = ['ENTRADA', 'SALIDA', 'MERMA'] as const;
export type TipoMovimiento = (typeof TIPOS_MOVIMIENTO)[number];

export const movimientoSchema = z.object({
  productoId: z.string().min(1, 'Seleccione un producto'),
  tipo: z.enum(TIPOS_MOVIMIENTO, 'Seleccione el tipo'),
  cantidad: z
    .number('Ingrese la cantidad')
    .int('Debe ser un número entero')
    .positive('Debe ser mayor a 0'),
  motivo: z.string().trim().min(4, 'Mínimo 4 caracteres').max(100, 'Máximo 100 caracteres'),
});

export type MovimientoEntrada = z.infer<typeof movimientoSchema>;

export interface Movimiento extends MovimientoEntrada {
  id: string;
  fecha: string;
  /** Id del movimiento que este ajuste inverso corrige. */
  revierteA?: string;
}

/** Cómo afecta cada tipo al stock: agregar un tipo nuevo solo exige una línea aquí. */
const SIGNO: Record<TipoMovimiento, 1 | -1> = { ENTRADA: 1, SALIDA: -1, MERMA: -1 };

type Cambio = Pick<Movimiento, 'tipo' | 'cantidad'>;

/** El stock siempre es entradas menos salidas; nunca se edita a mano. */
export const calcularStock = (movimientos: Cambio[]): number =>
  movimientos.reduce((stock, m) => stock + SIGNO[m.tipo] * m.cantidad, 0);

export const tipoInverso = (tipo: TipoMovimiento): TipoMovimiento =>
  SIGNO[tipo] === 1 ? 'SALIDA' : 'ENTRADA';
