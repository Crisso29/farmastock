import { z } from 'zod';

/** Reglas de producto: la ÚNICA fuente de verdad, usada por la web y por la API. */
export const CATEGORIAS = ['Analgésicos', 'Antibióticos', 'Vitaminas', 'Higiene', 'Equipos'] as const;

export const esPrecioRentable = (costo: number, venta: number): boolean => venta > costo;

const monto = (campo: string) =>
  z.number(`Ingrese el ${campo}`).positive(`El ${campo} debe ser mayor a 0`);

export const productoSchema = z
  .object({
    sku: z.string().regex(/^[A-Z]{3}-\d{4}$/, 'Use el formato ABC-0000 en mayúsculas'),
    codigoBarras: z.string().regex(/^\d{8,13}$/, 'Debe tener entre 8 y 13 dígitos'),
    nombre: z.string().trim().min(4, 'Mínimo 4 caracteres').max(80, 'Máximo 80 caracteres'),
    categoria: z.enum(CATEGORIAS, 'Seleccione una categoría'),
    costoCompra: monto('costo de compra'),
    precioVenta: monto('precio de venta'),
    stockMinimo: z
      .number('Ingrese el stock mínimo')
      .int('Debe ser un número entero')
      .positive('Debe ser mayor a 0'),
    esPerecedero: z.boolean(),
    fechaVencimiento: z.iso.date('Fecha inválida').nullable(),
  })
  .refine((p) => esPrecioRentable(p.costoCompra, p.precioVenta), {
    message: 'El precio de venta debe ser mayor al costo de compra',
    path: ['precioVenta'],
  })
  .refine((p) => !p.esPerecedero || p.fechaVencimiento !== null, {
    message: 'Un producto perecedero requiere fecha de vencimiento',
    path: ['fechaVencimiento'],
  });

/** Datos que escribe el usuario. */
export type ProductoEntrada = z.infer<typeof productoSchema>;

/** Producto guardado: el stock y el estado solo los controla el servidor. */
export interface Producto extends ProductoEntrada {
  id: string;
  stockActual: number;
  activo: boolean;
}

/** Punto de reorden: alerta cuando el stock iguala o baja del mínimo. */
export const esStockCritico = (p: Pick<Producto, 'stockActual' | 'stockMinimo'>): boolean =>
  p.stockActual <= p.stockMinimo;
